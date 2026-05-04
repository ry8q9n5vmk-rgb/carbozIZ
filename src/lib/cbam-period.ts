/**
 * CBAM rapor dönemi — tek otoriter helper.
 *
 * Neden var? Bir rapor:
 *   - Yıllık (2026+) → 12 ay
 *   - Üç aylık (2023-2025 geçiş) → 3 ay (Q1=Oca-Mar, Q2=Nis-Haz, ...)
 *
 * Bu mantık önceden 5 farklı route'a kopya-yapıştır edilmişti ve attachments
 * route'u eski `reportType === "ANNUAL"` formülünde kalmıştı — yıl sınırında
 * (2026) yanlış ay penceresi döndürüyordu. Artık tek formül, tek kaynak.
 *
 * Kanonik kural: yıl ≥ 2026 ise yıllık (quarter ne olursa olsun). Bu kural,
 * eski DB kayıtlarındaki reportType değerinden bağımsız doğru sonuç verir.
 */

export interface ReportPeriod {
  /** true → 12 ay, false → 3 ay */
  isAnnual: boolean;
  /** Başlangıç ayı, 1-12 */
  startMonth: number;
  /** Bitiş ayı, 1-12 (inclusive) */
  endMonth: number;
}

export function getReportPeriod(report: {
  year: number;
  quarter?: number | null;
}): ReportPeriod {
  const isAnnual = report.year >= 2026;
  if (isAnnual) {
    return { isAnnual: true, startMonth: 1, endMonth: 12 };
  }
  // 2025 ve öncesi için quarter zorunlu; yoksa Q1'e düş (savunmacı).
  const q = report.quarter ?? 1;
  const startMonth = (q - 1) * 3 + 1;
  return { isAnnual: false, startMonth, endMonth: startMonth + 2 };
}

/** Prisma `where` için `month: { gte, lte }` üreten kısayol. */
export function getMonthRange(report: { year: number; quarter?: number | null }) {
  const { startMonth, endMonth } = getReportPeriod(report);
  return { gte: startMonth, lte: endMonth };
}
