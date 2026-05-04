import * as XLSX from "xlsx";

/**
 * Dosya → satır dizisi dönüştürücüsü.
 *
 * CSV ve XLSX için SheetJS'in tek API yüzeyini kullanır. Sunucu tarafında
 * `XLSX.read(buffer, { type: "buffer" })` çağrısı dosya türünü otomatik tespit
 * eder; UTF-8 BOM, noktalı virgül delimeter, Türkçe karakterler desteklidir.
 *
 * Modüler tasarım: ERP sistemine özel dönüşümler için `adapters/` klasörüne
 * yeni dönüştürücüler eklenir ve `transformRow` aşamasında devreye alınır.
 */

export interface ParsedSheet {
  headers: string[];
  rows: Record<string, unknown>[];
  sheetName: string;
}

export function parseWorkbook(buffer: Buffer): ParsedSheet {
  const wb = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error("Dosyada sayfa bulunamadı");
  const sheet = wb.Sheets[sheetName];

  // header:1 → ilk satırı array olarak alırız; sonra kendi normalize'ımızı yapıyoruz.
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    raw: false, // sayıları string yerine number olarak verir (SheetJS davranışı)
    blankrows: false,
  });
  if (!aoa.length) return { headers: [], rows: [], sheetName };

  const rawHeaders = (aoa[0] as unknown[]).map((h) =>
    String(h ?? "").trim()
  );
  const headers = rawHeaders.filter(Boolean);

  const rows: Record<string, unknown>[] = [];
  for (let r = 1; r < aoa.length; r++) {
    const values = aoa[r] as unknown[];
    if (!values || values.every((v) => v == null || v === "")) continue;
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = values[c] ?? null;
    }
    rows.push(obj);
  }
  return { headers, rows, sheetName };
}

/* ------------------------------------------------------------------ */
/* Kolon otomatik eşleştirme (auto-mapping)                            */
/* ------------------------------------------------------------------ */

/**
 * Sistem alan adı → eşleşme için aranan başlık alternatifleri.
 * Tamamı Türkçe + İngilizce varyantları içerir; eşleşme normalize edilmiş
 * (küçük harf, tire/alt çizgi/boşluk sadeleştirmesi) üzerinden yapılır.
 */
export const FIELD_ALIASES: Record<string, string[]> = {
  date: ["date", "tarih", "fatura tarihi", "donem", "period", "tarih bilgisi"],
  year: ["year", "yil", "yıl"],
  month: ["month", "ay"],
  facilityId: ["facility id", "tesis id", "tesis kodu", "facility code"],
  facilityName: ["facility", "facility name", "tesis", "tesis adi", "tesis adı"],
  category: ["category", "kategori", "yakit tipi", "yakıt tipi", "energy type", "enerji tipi", "enerji türü"],
  scope: ["scope", "kapsam"],
  quantity: ["quantity", "miktar", "tuketim", "tuketim miktari", "tüketim", "consumption", "consumption value"],
  unit: ["unit", "birim"],
  emissionFactor: ["emission factor", "emisyon faktoru", "emisyon faktörü", "factor", "faktor"],
  notes: ["notes", "not", "notlar", "aciklama", "açıklama", "description"],
  referenceDoc: ["reference", "reference doc", "reference document no", "fatura no", "belge no", "referans no"],
  productionTons: ["production", "uretim", "üretim", "production tons", "uretim miktari"],
  productCnCode: ["cn code", "gtip", "gtip kodu", "cn", "product cn code"],
};

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/[_\-\.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function autoDetectMapping(headers: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  const normalizedHeaders = headers.map((h) => ({ raw: h, norm: normalize(h) }));

  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    const normAliases = aliases.map(normalize);
    const hit = normalizedHeaders.find((h) => normAliases.includes(h.norm));
    if (hit) result[field] = hit.raw;
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Değer normalizasyonu                                                */
/* ------------------------------------------------------------------ */

export function parseDateLike(value: unknown): { year: number; month: number } | null {
  if (!value) return null;
  if (value instanceof Date && !isNaN(value.getTime())) {
    return { year: value.getFullYear(), month: value.getMonth() + 1 };
  }
  const s = String(value).trim();
  if (!s) return null;

  // dd.mm.yyyy veya dd/mm/yyyy
  const tr = s.match(/^(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{4})$/);
  if (tr) {
    return { year: Number(tr[3]), month: Number(tr[2]) };
  }
  // yyyy-mm-dd veya yyyy/mm[/dd]
  const iso = s.match(/^(\d{4})[.\/\-](\d{1,2})(?:[.\/\-]\d{1,2})?/);
  if (iso) {
    return { year: Number(iso[1]), month: Number(iso[2]) };
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) return { year: d.getFullYear(), month: d.getMonth() + 1 };
  return null;
}

export function parseNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  // "1.234,56" (TR) veya "1,234.56" (EN) → 1234.56
  let s = String(value).trim().replace(/\s/g, "");
  if (s.includes(",") && s.includes(".")) {
    // TR: binlik ".", ondalık ","  | EN: binlik ",", ondalık "."
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.includes(",")) {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
