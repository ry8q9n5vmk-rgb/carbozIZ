import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseWorkbook, autoDetectMapping } from "@/lib/import/parser";
import { importEmissionRows } from "@/lib/import/service";
import { FIELD_ALIASES } from "@/lib/import/parser";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, fail } from "@/lib/api-response";

/**
 * Manuel toplu içe aktarma endpoint'i — 3-adımlı wizard ile tüketilir.
 *
 *   mode=preview : multipart dosyasını parse eder, başlıkları + ilk 20 satırı +
 *                  otomatik kolon eşleştirmesini döner. Hiçbir yazma yapmaz.
 *
 *   mode=commit  : multipart dosyasını + kullanıcı-onaylı columnMapping JSON'ını
 *                  kabul eder, bulk insert yapar, ImportJob kaydı açar.
 *
 * Neden tek route? Dosyanın iki kez yüklenmesi gereksiz; wizard state'i mapping'den
 * ibaret. İstemci preview sonrası mapping'i locally saklar, commit'te dosyayla
 * birlikte geri gönderir.
 */

export const runtime = "nodejs"; // xlsx Buffer kullanıyor

export async function POST(req: NextRequest) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return badRequest("multipart/form-data bekleniyor");
  }
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return badRequest("Dosya bulunamadı");
  }
  const mode = String(formData.get("mode") || "preview");
  if (mode !== "preview" && mode !== "commit") {
    return badRequest("Geçersiz mode (preview|commit)");
  }

  // Dosya boyutu sınırı — 5 MB (kötüye kullanımı önler)
  if (file.size > 5 * 1024 * 1024) {
    return fail("Dosya 5 MB'ı aşamaz", 413);
  }

  let parsed;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    parsed = parseWorkbook(buffer);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "bilinmeyen hata";
    return badRequest("Dosya ayrıştırılamadı: " + msg);
  }

  if (parsed.rows.length === 0) {
    return badRequest("Dosyada veri satırı yok");
  }
  if (parsed.rows.length > 5000) {
    return fail("Tek seferde en fazla 5000 satır aktarılabilir", 413);
  }

  // --- PREVIEW ------------------------------------------------------------
  if (mode === "preview") {
    const suggestedMapping = autoDetectMapping(parsed.headers);

    // Fetch DB facilities for name-matching feedback
    const dbFacilities = await prisma.facility.findMany({
      where: { companyId: g.companyId },
      select: { id: true, name: true },
    });

    let facilityMatch: {
      matched: string[];
      unmatched: string[];
      available: { id: string; name: string }[];
    } | null = null;

    const facilityNameCol = suggestedMapping.facilityName;
    if (facilityNameCol) {
      const fileNames = Array.from(
        new Set(
          parsed.rows
            .map((r) => String(r[facilityNameCol] ?? "").trim())
            .filter(Boolean)
        )
      );
      const dbNameSet = new Set(dbFacilities.map((f) => f.name.trim().toLowerCase()));
      facilityMatch = {
        matched: fileNames.filter((n) => dbNameSet.has(n.toLowerCase())),
        unmatched: fileNames.filter((n) => !dbNameSet.has(n.toLowerCase())),
        available: dbFacilities,
      };
    } else {
      // No facility name column detected — still return available facilities
      facilityMatch = { matched: [], unmatched: [], available: dbFacilities };
    }

    return ok({
      fileName: file.name,
      sheetName: parsed.sheetName,
      headers: parsed.headers,
      rowCount: parsed.rows.length,
      sampleRows: parsed.rows.slice(0, 20),
      suggestedMapping,
      systemFields: Object.keys(FIELD_ALIASES),
      facilityMatch,
    });
  }

  // --- COMMIT -------------------------------------------------------------
  const mappingRaw = formData.get("mapping");
  let mapping: Record<string, string> = {};
  if (mappingRaw) {
    try {
      mapping = JSON.parse(String(mappingRaw));
    } catch {
      return badRequest("mapping JSON'u çözümlenemedi");
    }
  }

  const result = await importEmissionRows(parsed.rows, {
    companyId: g.companyId,
    createdBy: g.session.user.id,
    columnMapping: mapping,
  });

  await prisma.importJob.create({
    data: {
      companyId: g.companyId,
      source: "MANUAL_UPLOAD",
      fileName: file.name,
      totalRows: result.totalRows,
      importedRows: result.imported,
      failedRows: result.failed,
      errors:
        result.errors.length > 0
          ? JSON.stringify(result.errors.slice(0, 200))
          : null,
      status: result.imported > 0 ? "COMPLETED" : "FAILED",
      createdBy: g.session.user.id,
    },
  });

  if (result.imported > 0) revalidateDashboard();
  return ok(result);
}
