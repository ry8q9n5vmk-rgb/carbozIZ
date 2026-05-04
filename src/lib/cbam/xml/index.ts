/**
 * CBAM XML builder — public API.
 *
 * Eskiden `src/lib/cbam-xml.ts` (626 satır) tek dosyaydı. Faz 5'te bölündü:
 *
 *   shared.ts    → tipler + escape/sayı/tarih helper'ları + ortak render parçaları
 *   quarterly.ts → buildCbamQuarterlyXml (geçiş dönemi 2023-2025, QR-1.4)
 *   annual.ts    → buildCbamAnnualXml    (kesin dönem 2026+, AR-2.0)
 *   index.ts     → barrel + cbamXmlFilename
 *
 * Tüketici kod tarafında değişiklik tek import path:
 *   import { ... } from "@/lib/cbam-xml"  →  import { ... } from "@/lib/cbam/xml"
 */

export { buildCbamQuarterlyXml } from "./quarterly";
export { buildCbamAnnualXml } from "./annual";
export type { CbamXmlContext, CbamXmlRecord } from "./shared";
export { isValidCbamGood } from "@/lib/cbam/is-valid-good";

/**
 * CBAM XML dosya adı kuralı:
 *   • Quarterly  →  CBAM_QR_<year>_Q<quarter>_<short>.xml
 *   • Annual     →  CBAM_AR_<year>_<short>.xml
 * `short` = report.id'nin son 6 karakteri, büyük harf.
 */
export function cbamXmlFilename(
  year: number,
  quarter: number | null,
  reportId: string,
  reportType: "QUARTERLY" | "ANNUAL" = "QUARTERLY"
): string {
  const short = reportId.slice(-6).toUpperCase();
  if (reportType === "ANNUAL" || quarter == null) {
    return `CBAM_AR_${year}_${short}.xml`;
  }
  return `CBAM_QR_${year}_Q${quarter}_${short}.xml`;
}
