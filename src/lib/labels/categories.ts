/**
 * CBAM emisyon kategori (yakıt + enerji) etiketleri — TEK kaynak.
 *
 * Önceden üç ayrı yerde birebir aynı sözlük vardı:
 *   • src/app/dashboard/cbam/page.tsx        (Unicode)
 *   • src/lib/pdf/cbam-report/utils.ts        (ASCII — jsPDF font kısıtı)
 *   • src/lib/constants.ts EMISSION_FACTORS   (label alanı, Unicode)
 *
 * Artık UI burayı; PDF/XML ASCII varyantını kullanır.
 *
 * Not: hammadde / Scope 3 kategorileri (RAW_*) ayrı; bunlar yalnızca
 * EMISSION_FACTORS'tan label alır çünkü çok daha geniş bir set.
 */

export const CATEGORY_LABELS: Record<string, string> = {
  NATURAL_GAS: "Doğalgaz",
  DIESEL: "Dizel",
  FUEL_OIL: "Fuel Oil",
  LPG: "LPG",
  COAL: "Kömür",
  ELECTRICITY: "Elektrik",
  STEAM: "Buhar",
  OTHER: "Diğer",
};

export const CATEGORY_LABELS_ASCII: Record<string, string> = {
  NATURAL_GAS: "Dogalgaz",
  DIESEL: "Dizel",
  FUEL_OIL: "Fuel Oil",
  LPG: "LPG",
  COAL: "Komur",
  ELECTRICITY: "Elektrik",
  STEAM: "Buhar",
  OTHER: "Diger",
};

/** Kategoriye Türkçe etiket; bilinmiyorsa ham anahtarı döner. */
export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

/** PDF gibi ASCII-only render için. */
export function getCategoryLabelAscii(category: string): string {
  return CATEGORY_LABELS_ASCII[category] ?? category;
}
