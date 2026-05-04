/**
 * CBAM kapsamındaki sektör etiketleri — TEK kaynak.
 *
 * Önceden üç ayrı yerde tanımlıydı:
 *   • lib/constants.ts                       (Unicode)
 *   • lib/pdf/cbam-report/utils.ts           (ASCII)
 *   • app/api/register/route.ts (yerel)      (Unicode)
 *
 * Sektör listesi `Company.sector` alanıyla birebir uyumludur:
 *   STEEL | ALUMINUM | CEMENT | FERTILIZER | ELECTRICITY | HYDROGEN | OTHER
 */

export const SECTOR_LABELS: Record<string, string> = {
  STEEL: "Çelik",
  ALUMINUM: "Alüminyum",
  CEMENT: "Çimento",
  FERTILIZER: "Gübre",
  ELECTRICITY: "Elektrik",
  HYDROGEN: "Hidrojen",
  OTHER: "Diğer",
};

export const SECTOR_LABELS_ASCII: Record<string, string> = {
  STEEL: "Celik",
  ALUMINUM: "Aluminyum",
  CEMENT: "Cimento",
  FERTILIZER: "Gubre",
  ELECTRICITY: "Elektrik",
  HYDROGEN: "Hidrojen",
  OTHER: "Diger",
};

/** UI için Unicode etiket; eşleşmezse ham anahtarı döner. */
export function getSectorLabel(sector: string): string {
  return SECTOR_LABELS[sector] ?? sector;
}

/** PDF/XML için ASCII etiket. */
export function getSectorLabelAscii(sector: string): string {
  return SECTOR_LABELS_ASCII[sector] ?? sector;
}
