import { prisma } from "@/lib/prisma";
import { emissionRowSchema, type RowError, type EmissionRow } from "@/lib/import/schema";
import { parseDateLike, parseNumber } from "@/lib/import/parser";
import { round2 } from "@/lib/utils";

/**
 * Import core — tek satır veriyi normalize eder, Zod ile doğrular,
 * tesis lookup yapar, sonra (facility, year, month) bazında gruplayarak
 * EmissionRecord + EmissionEntry kayıtlarını toplu ekler.
 *
 * Girdi: raw rows (string → any). Kaynak CSV/XLSX satırları VEYA ERP JSON payload'u.
 * Çıktı: { imported, failed, errors[] }
 *
 * Yazılan kayıtlar DAİMA DRAFT statüsünde başlar — admin onaylayana kadar resmî
 * emisyon sayılmaz. Bu güvenli bir varsayılan.
 */

export interface ImportOptions {
  companyId: string;
  createdBy?: string;
  /**
   * Kaynak → CSV/XLSX durumunda header→field eşleştirmesi. ERP webhook payload
   * zaten alan adlarıyla geliyorsa boş bırakılabilir (identity mapping).
   */
  columnMapping?: Record<string, string>; // { systemField: sourceHeader }
}

export interface ImportResult {
  imported: number;
  failed: number;
  totalRows: number;
  errors: RowError[];
  recordIds: string[];
}

/** Kaynak satırdaki değeri sistem alanına dönüştürür. */
function pickValue(
  row: Record<string, unknown>,
  systemField: string,
  mapping?: Record<string, string>
): unknown {
  const sourceKey = mapping?.[systemField] ?? systemField;
  return row[sourceKey];
}

/** Bir ham satırı Zod şemasına uygun nesneye dönüştürmeyi dener. */
function coerceRow(
  raw: Record<string, unknown>,
  mapping?: Record<string, string>
): { ok: true; value: EmissionRow } | { ok: false; errors: RowError[] } {
  const dateRaw = pickValue(raw, "date", mapping);
  const yearRaw = pickValue(raw, "year", mapping);
  const monthRaw = pickValue(raw, "month", mapping);
  let year: number | undefined;
  let month: number | undefined;
  if (yearRaw != null && monthRaw != null) {
    year = Number(yearRaw);
    month = Number(monthRaw);
  } else if (dateRaw) {
    const parsed = parseDateLike(dateRaw);
    if (parsed) {
      year = parsed.year;
      month = parsed.month;
    }
  }

  const candidate: Record<string, unknown> = {
    year,
    month,
    date: dateRaw == null ? undefined : String(dateRaw),
    facilityId: pickValue(raw, "facilityId", mapping) || undefined,
    facilityName: pickValue(raw, "facilityName", mapping) || undefined,
    category: normalizeEnum(pickValue(raw, "category", mapping)),
    scope: normalizeEnum(pickValue(raw, "scope", mapping)),
    quantity: parseNumber(pickValue(raw, "quantity", mapping)) ?? undefined,
    unit: normalizeEnum(pickValue(raw, "unit", mapping)),
    emissionFactor: parseNumber(pickValue(raw, "emissionFactor", mapping)) ?? undefined,
    notes: strOrUndef(pickValue(raw, "notes", mapping)),
    referenceDoc: strOrUndef(pickValue(raw, "referenceDoc", mapping)),
    productionTons: parseNumber(pickValue(raw, "productionTons", mapping)) ?? undefined,
    productCnCode: strOrUndef(pickValue(raw, "productCnCode", mapping)),
  };

  const parsed = emissionRowSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((iss) => ({
        row: 0, // caller dolduracak
        field: iss.path.join("."),
        message: iss.message,
      })),
    };
  }
  return { ok: true, value: parsed.data };
}

function normalizeEnum(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  return String(value).trim().toUpperCase().replace(/\s+/g, "_");
}
function strOrUndef(value: unknown): string | undefined {
  if (value == null) return undefined;
  const s = String(value).trim();
  return s === "" ? undefined : s;
}

/** Scope-farkındalıklı emisyon hesabı — /api/emissions ile aynı mantık. */
function computeEmission(scope: string, quantity: number, factor: number): number {
  if (scope === "SCOPE_3_EMBEDDED") return quantity * factor;
  return (quantity * factor) / 1000;
}

/**
 * Ana giriş noktası. Raw satır listesini alır, hepsini normalize + doğrular +
 * gruplayıp DB'ye yazar.
 */
export async function importEmissionRows(
  rawRows: Record<string, unknown>[],
  opts: ImportOptions
): Promise<ImportResult> {
  const errors: RowError[] = [];
  const validated: Array<{ row: number; value: EmissionRow }> = [];
  const failedRowNumbers = new Set<number>();

  // 1) Satır bazlı doğrulama
  for (let i = 0; i < rawRows.length; i++) {
    const rowNum = i + 2; // +2: header satırı (1) + 1-index
    const res = coerceRow(rawRows[i], opts.columnMapping);
    if (!res.ok) {
      for (const e of res.errors) errors.push({ ...e, row: rowNum });
      failedRowNumbers.add(rowNum);
    } else {
      validated.push({ row: rowNum, value: res.value });
    }
  }

  // 2) Şirketin tesislerini tek sorguda çek — ad/ID lookup'ı için bellekte çöz.
  const facilities = await prisma.facility.findMany({
    where: { companyId: opts.companyId },
    select: { id: true, name: true },
  });
  const byId = new Map(facilities.map((f) => [f.id, f]));
  const byName = new Map(facilities.map((f) => [f.name.trim().toLowerCase(), f]));

  // 3) Grup anahtarı: facilityId__year__month
  type Group = {
    facilityId: string;
    year: number;
    month: number;
    entries: Array<{
      category: string;
      scope: string;
      quantity: number;
      unit: string;
      emissionFactor: number;
      calculatedEmission: number;
      notes: string | null;
    }>;
    scope1Total: number;
    scope2Total: number;
    embeddedTotal: number;
    productionTons: number;
    productCnCode: string | null;
  };
  const groups = new Map<string, Group>();

  for (const { row: rowNum, value: row } of validated) {
    // Tesisi çöz
    let facilityId = row.facilityId;
    if (!facilityId && row.facilityName) {
      facilityId = byName.get(row.facilityName.trim().toLowerCase())?.id;
    }
    if (facilityId && !byId.has(facilityId)) facilityId = undefined;

    if (!facilityId) {
      errors.push({
        row: rowNum,
        field: "facilityId",
        message: `Tesis bulunamadı: ${row.facilityId ?? row.facilityName ?? "-"}`,
      });
      failedRowNumbers.add(rowNum);
      continue;
    }

    const year = row.year!; // refine ile garanti
    const month = row.month!;
    const key = `${facilityId}__${year}__${month}`;
    let g = groups.get(key);
    if (!g) {
      g = {
        facilityId,
        year,
        month,
        entries: [],
        scope1Total: 0,
        scope2Total: 0,
        embeddedTotal: 0,
        productionTons: 0,
        productCnCode: null,
      };
      groups.set(key, g);
    }

    const calc = computeEmission(row.scope, row.quantity, row.emissionFactor);
    g.entries.push({
      category: row.category,
      scope: row.scope,
      quantity: row.quantity,
      unit: row.unit,
      emissionFactor: row.emissionFactor,
      calculatedEmission: round2(calc),
      notes:
        [row.notes, row.referenceDoc ? `Ref: ${row.referenceDoc}` : null]
          .filter(Boolean)
          .join(" · ") || null,
    });
    if (row.scope === "SCOPE_1") g.scope1Total += calc;
    else if (row.scope === "SCOPE_2") g.scope2Total += calc;
    else if (row.scope === "SCOPE_3_EMBEDDED") g.embeddedTotal += calc;

    if (row.productionTons && row.productionTons > g.productionTons) {
      g.productionTons = row.productionTons;
    }
    if (row.productCnCode && !g.productCnCode) g.productCnCode = row.productCnCode;
  }

  // 4) DB'ye yaz — tek transaction; hata olursa hepsi geri alınır.
  const recordIds: string[] = [];
  if (groups.size > 0) {
    await prisma.$transaction(async (tx) => {
      for (const g of Array.from(groups.values())) {
        const rec = await tx.emissionRecord.create({
          data: {
            facilityId: g.facilityId,
            year: g.year,
            month: g.month,
            scope1Total: round2(g.scope1Total),
            scope2Total: round2(g.scope2Total),
            embeddedTotal: round2(g.embeddedTotal),
            productionTons: g.productionTons,
            productCnCode: g.productCnCode,
            status: "DRAFT", // import her zaman taslakla gelir
            entries: { create: g.entries },
          },
          select: { id: true },
        });
        recordIds.push(rec.id);
      }
    });
  }

  const imported = rawRows.length - failedRowNumbers.size;

  return {
    imported,
    failed: failedRowNumbers.size,
    totalRows: rawRows.length,
    errors,
    recordIds,
  };
}
