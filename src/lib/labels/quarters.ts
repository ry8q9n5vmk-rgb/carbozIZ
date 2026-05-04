/**
 * CBAM çeyrek dönem etiketleri — TEK kaynak.
 *
 * Çeyreklik raporlama yalnızca 2023-Q4 → 2025-Q4 arası geçerlidir; 2026'dan
 * itibaren yıllık beyannameye geçilir. Bu liste UI'da çeyrek seçici ve PDF
 * başlığında kullanılır.
 *
 * Şu anda yalnızca PDF tarafı aktif — Unicode varyantı eklendiğinde dashboard
 * CBAM sayfası da burayı kullanabilir.
 */

export const QUARTER_LABELS = [
  "Q1 (Ocak-Mart)",
  "Q2 (Nisan-Haziran)",
  "Q3 (Temmuz-Eylül)",
  "Q4 (Ekim-Aralık)",
] as const;

export const QUARTER_LABELS_ASCII = [
  "Q1 (Ocak-Mart)",
  "Q2 (Nisan-Haziran)",
  "Q3 (Temmuz-Eylul)",
  "Q4 (Ekim-Aralik)",
] as const;

/** 1-4 çeyrek numarasından Unicode etiket. */
export function getQuarterLabel(quarter: number): string {
  return QUARTER_LABELS[quarter - 1] ?? "";
}

/** 1-4 çeyrek numarasından ASCII etiket; PDF/XML için. */
export function getQuarterLabelAscii(quarter: number): string {
  return QUARTER_LABELS_ASCII[quarter - 1] ?? "";
}
