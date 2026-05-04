/**
 * Bir CBAM raporunun stored toplamlarının canlı emisyon kayıtlarına göre
 * güncel olup olmadığını tespit eder.
 *
 * Akış: Rapor oluşturulduğunda `totalEmbeddedEmissions` ve `estimatedCbamCost`
 * o anki periyot kayıtlarından hesaplanıp DB'ye yazılır. Sonradan kullanıcı
 * o periyottaki emisyon kayıtlarını günceller / yenisini ekler → stored değer
 * eskiyebilir. Bu helper her rapor için "live" toplamı yeniden hesaplar ve
 * `needsRefresh` bayrağı üretir; UI bu bayrağa göre "Raporu Yenile" uyarısı
 * gösterir.
 *
 * Önceden bu mantık `app/api/cbam/route.ts` GET içinde inline duruyordu;
 * artık tek noktadan.
 */

import {
  computeFootprintTotals,
  computeEstimatedCbamCost,
} from "@/lib/emission-totals";
import { getReportPeriod } from "@/lib/cbam-period";
import { round2 } from "@/lib/utils";

export interface ReportRefreshState {
  liveTotal: number;
  liveCost: number;
  needsRefresh: boolean;
  /** Periyottaki kayıtlardaki en son güncelleme; rapor "ne zamandan beri stale" bilgisi. */
  mostRecentEmissionChange: Date | null;
}

interface ReportLike {
  year: number;
  quarter: number | null;
  euEtsPrice: number;
  totalEmbeddedEmissions: number;
  estimatedCbamCost: number;
}

interface RecordLike {
  year: number;
  month: number;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal: number | null;
  productionTons: number | null;
  productCnCode: string | null;
  updatedAt: Date;
}

/**
 * Tek rapor için "stored vs live" karşılaştırması.
 *
 * `allRecords` listesi şirketteki TÜM ilgili yılların kayıtlarını içerebilir;
 * helper kendisi `getReportPeriod()` ile filtreler. Bu sayede caller tek
 * sorguyla N rapor için kullanabilir (N+1 önlenir).
 */
export function detectReportRefreshState(
  report: ReportLike,
  allRecords: RecordLike[]
): ReportRefreshState {
  const { startMonth, endMonth } = getReportPeriod(report);

  const periodRecords = allRecords.filter(
    (rec) => rec.year === report.year && rec.month >= startMonth && rec.month <= endMonth
  );

  const fp = computeFootprintTotals(periodRecords);
  const liveTotal = round2(fp.total);
  const liveCost = round2(computeEstimatedCbamCost(fp, report.euEtsPrice));
  const storedTotal = round2(report.totalEmbeddedEmissions);
  const storedCost = round2(report.estimatedCbamCost);

  const mostRecentEmissionChange = periodRecords.reduce<Date | null>(
    (max, rec) => (max == null || rec.updatedAt > max ? rec.updatedAt : max),
    null
  );

  const needsRefresh =
    Math.abs(storedTotal - liveTotal) > 0.01 ||
    Math.abs(storedCost - liveCost) > 0.01;

  return { liveTotal, liveCost, needsRefresh, mostRecentEmissionChange };
}
