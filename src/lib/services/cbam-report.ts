import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getReportPeriod, type ReportPeriod } from "@/lib/cbam-period";
import {
  computeFootprintTotals,
  computeEstimatedCbamCost,
  type EmissionFootprint,
} from "@/lib/emission-totals";
import {
  generateStrategicInsights,
  type StrategicInsight,
} from "@/lib/insights";
import { round2 } from "@/lib/utils";

/**
 * CBAM raporu servis katmanı.
 *
 * Önceden PDF/XML route'larının her biri ~30-40 satırlık aynı veri hazırlık
 * bloğunu çalıştırıyordu (rapor yükle → period → records + includes →
 * footprint → cost). Bu modül o ortak işi tek yere alır:
 *
 *   PDF route   → loadCbamReportContext + syncStaleReportTotals +
 *                 loadStrategicInsights → buildCbamReportPdf()
 *   XML route   → loadCbamReportContext + syncStaleReportTotals +
 *                 cleanRecords filtresi → buildCbamQuarterly/AnnualXml()
 *   PATCH route → recalcReportTotals(report) (sadece toplamları döner)
 *
 * Şirket sahipliği `loadCbamReportContext` içinde doğrulanır; null dönerse
 * route 404 döndürür. Böylece her route'ta tekrar eden ownership check kalkar.
 */

// ---------------------------------------------------------------------------
// Tipler — Prisma get-payload üzerinden türetilir; include şeması değiştiğinde
// tip tutarsızlığı derleme zamanında yakalanır.
// ---------------------------------------------------------------------------

const HEAVY_RECORD_INCLUDE = {
  facility: true,
  entries: {
    include: {
      attachments: {
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSize: true,
          uploadedAt: true,
        },
      },
    },
  },
} satisfies Prisma.EmissionRecordInclude;

export type CbamReportRecord = Prisma.EmissionRecordGetPayload<{
  include: typeof HEAVY_RECORD_INCLUDE;
}>;

export type CbamReportWithCompany = Prisma.CbamReportGetPayload<{
  include: { company: true };
}>;

export interface CbamReportContext {
  report: CbamReportWithCompany;
  period: ReportPeriod;
  records: CbamReportRecord[];
  footprint: EmissionFootprint;
  estimatedCbamCost: number;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * PDF/XML route'larının ortak veri hazırlığı.
 *
 *   1. Raporu çek + company include
 *   2. Şirket sahipliğini doğrula → mismatch ise null
 *   3. Dönem penceresini hesapla
 *   4. Periyot kayıtlarını "heavy" include ile getir (entries + attachments)
 *   5. Footprint + estimatedCbamCost hesapla (tek-kaynak: emission-totals)
 *
 * `null` dönerse rapor yoktur veya başka şirkete aittir; route 404 verir.
 */
export async function loadCbamReportContext(
  reportId: string,
  companyId: string
): Promise<CbamReportContext | null> {
  const report = await prisma.cbamReport.findUnique({
    where: { id: reportId },
    include: { company: true },
  });
  if (!report || report.companyId !== companyId) return null;

  const period = getReportPeriod(report);
  const records = await prisma.emissionRecord.findMany({
    where: {
      facility: { companyId },
      year: report.year,
      month: { gte: period.startMonth, lte: period.endMonth },
    },
    include: HEAVY_RECORD_INCLUDE,
    orderBy: [{ facility: { name: "asc" } }, { month: "asc" }],
  });

  const footprint = computeFootprintTotals(records);
  const estimatedCbamCost = computeEstimatedCbamCost(footprint, report.euEtsPrice);

  return { report, period, records, footprint, estimatedCbamCost };
}

/**
 * Rapor üretirken DB'deki cached toplamlar canlı veriden farklıysa sessizce
 * günceller — best-effort, başarısız olsa bile akış bloklanmaz.
 *
 * Senaryo: kullanıcı raporu Q2'de oluşturdu (DRAFT), sonra Q2 emisyonlarına
 * yeni bir kayıt ekledi → DB stored hala eski. PDF/XML üretiminde live
 * footprint hesaplanır ve buradaki sync stored=live yapar.
 */
export async function syncStaleReportTotals(
  ctx: CbamReportContext
): Promise<void> {
  const { report, footprint, estimatedCbamCost } = ctx;
  const totalDrift = Math.abs(report.totalEmbeddedEmissions - footprint.total);
  const costDrift = Math.abs(report.estimatedCbamCost - estimatedCbamCost);
  if (totalDrift <= 0.01 && costDrift <= 0.01) return;

  await prisma.cbamReport
    .update({
      where: { id: report.id },
      data: {
        totalEmbeddedEmissions: round2(footprint.total),
        estimatedCbamCost: round2(estimatedCbamCost),
      },
    })
    .catch(() => {
      // sessiz: rapor üretimi devam etmeli.
    });
}

/**
 * Stratejik içgörüleri üretir; geçmiş yıl karşılaştırması için ek bir DB
 * sorgusu yapar (önceki yılın aynı dönemi).
 *
 * Çıktı saf veridir; PDF veya UI tarafı ayrı ayrı render eder.
 */
export async function loadStrategicInsights(
  ctx: CbamReportContext
): Promise<StrategicInsight[]> {
  const { report, period, records, footprint } = ctx;

  const prevRecords = await prisma.emissionRecord.findMany({
    where: {
      facility: { companyId: report.companyId },
      year: report.year - 1,
      month: { gte: period.startMonth, lte: period.endMonth },
    },
    select: {
      scope1Total: true,
      scope2Total: true,
      embeddedTotal: true,
      productionTons: true,
      productCnCode: true,
    },
  });
  const prevFootprint = computeFootprintTotals(prevRecords);

  return generateStrategicInsights(
    footprint,
    records.map((r) => ({
      facilityId: r.facilityId,
      facility: { name: r.facility.name, city: r.facility.city },
      month: r.month,
      scope1Total: r.scope1Total,
      scope2Total: r.scope2Total,
      embeddedTotal: r.embeddedTotal ?? 0,
      productionTons: r.productionTons,
    })),
    {
      euEtsPrice: report.euEtsPrice,
      previousTotal: prevFootprint.total > 0 ? prevFootprint.total : null,
    }
  );
}

// ---------------------------------------------------------------------------
// PATCH recalc — sadece toplamları döner; caller DB update payload'ına ekler.
// "Heavy" include kullanmaz; performanslıdır (sadece 5 alan select edilir).
// ---------------------------------------------------------------------------

interface RecalcInput {
  year: number;
  quarter: number | null;
  companyId: string;
  euEtsPrice: number;
}

export interface RecalcResult {
  totalEmbeddedEmissions: number;
  estimatedCbamCost: number;
}

export async function recalcReportTotals(
  report: RecalcInput
): Promise<RecalcResult> {
  const { startMonth, endMonth } = getReportPeriod(report);
  const periodRecords = await prisma.emissionRecord.findMany({
    where: {
      facility: { companyId: report.companyId },
      year: report.year,
      month: { gte: startMonth, lte: endMonth },
    },
    select: {
      scope1Total: true,
      scope2Total: true,
      embeddedTotal: true,
      productionTons: true,
      productCnCode: true,
    },
  });
  const fp = computeFootprintTotals(periodRecords);
  return {
    totalEmbeddedEmissions: round2(fp.total),
    estimatedCbamCost: round2(computeEstimatedCbamCost(fp, report.euEtsPrice)),
  };
}
