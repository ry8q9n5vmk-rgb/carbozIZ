/**
 * Türkçe ay etiketleri — TEK kaynak.
 *
 * Önceden üç ayrı yerde tanımlıydı:
 *   • lib/constants.ts                       (Unicode: "Şubat", "Ağustos", ...)
 *   • lib/pdf/cbam-report/utils.ts           (ASCII:   "Subat", "Agustos", ...)
 *   • lib/insights.ts (MONTH_TR)             (ASCII)
 *
 * Artık UI burayı (Unicode); PDF builder ve içgörü motoru ASCII varyantını
 * kullanır. jsPDF'in default helvetica fontu Türkçe karakterleri desteklemediği
 * için ASCII varyant zorunludur.
 */

/** Ocak..Aralık — UI için, Türkçe Unicode. */
export const MONTH_LABELS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
] as const;

/** Ocak..Aralık — PDF / XML / harici sistemler için, ASCII güvenli. */
export const MONTH_LABELS_ASCII = [
  "Ocak", "Subat", "Mart", "Nisan", "Mayis", "Haziran",
  "Temmuz", "Agustos", "Eylul", "Ekim", "Kasim", "Aralik",
] as const;

/** 1-12 ay numarasından Unicode etiket; geçersizse boş string. */
export function getMonthLabel(month: number): string {
  return MONTH_LABELS[month - 1] ?? "";
}

/** 1-12 ay numarasından ASCII etiket; PDF/XML için. */
export function getMonthLabelAscii(month: number): string {
  return MONTH_LABELS_ASCII[month - 1] ?? "";
}
