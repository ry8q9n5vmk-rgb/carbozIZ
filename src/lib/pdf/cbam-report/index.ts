import { jsPDF } from "jspdf";
import type { StrategicInsight } from "@/lib/insights";
import { MONTH_LABELS } from "./utils";
import {
  renderHeader,
  renderTitle,
  renderCompanyInfo,
  renderSummaryCards,
  renderFacilityBreakdown,
  renderMonthlyBreakdown,
  renderAttachments,
  renderVerifier,
  renderInsights,
  renderMethodology,
  renderPageFooters,
  type FacilityRow,
  type MonthlyRow,
  type AttachmentRow,
} from "./sections";

/**
 * CBAM PDF raporu orchestrator.
 *
 * Sorumluluk bölüşümü:
 *   • route handler  → auth, DB sorgusu, hesaplama, context hazırlama
 *   • buildCbamReportPdf (burası) → doc'u bölüm bölüm doldur
 *   • sections.ts    → tek tek görsel bölümler
 *   • utils.ts       → palet, formatter, layout sabitleri
 *
 * Bölüm sırası değiştirilmek istenirse SADECE bu dosyanın `buildCbamReportPdf`
 * gövdesi ile oynamak yeterli.
 */

// ---------------------------------------------------------------------------
// Kaynak veri (EmissionRecord benzeri) → bölüm-özel satır dönüşümü için tipler
// Route handler DB'den gelen alanları bu şekle indirger; sections.ts bu saf
// tiplere bağımlı kalır (Prisma tiplerinden bağımsızlık).
// ---------------------------------------------------------------------------

export interface CbamReportInput {
  report: {
    id: string;
    year: number;
    quarter: number | null;
    status: string;
    createdAt: Date;
    euEtsPrice: number;
    verifierId: string | null;
    verifierStatement: string | null;
    company: {
      name: string;
      sector: string;
      country: string;
      taxId: string | null;
      city: string | null;
    };
  };
  period: {
    isAnnual: boolean;
    startMonth: number;
    endMonth: number;
  };
  totals: {
    totalEmissions: number;
    cbamCost: number;
    recordCount: number;
  };
  facilityRows: FacilityRow[];
  monthlyRows: MonthlyRow[];
  attachmentRows: AttachmentRow[];
  insights: StrategicInsight[];
}

/**
 * Tek çağrıda tüm CBAM raporunu üret. `doc` hazır bir jsPDF instance'ı olmalı.
 */
export function buildCbamReportPdf(doc: jsPDF, input: CbamReportInput): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  y = renderHeader(doc, y, {
    pageWidth,
    reportId: input.report.id,
    createdAt: input.report.createdAt,
    status: input.report.status,
  });

  y = renderTitle(doc, y, {
    pageWidth,
    isAnnual: input.period.isAnnual,
    year: input.report.year,
    quarter: input.report.quarter,
  });

  y = renderCompanyInfo(doc, y, input.report.company);

  y = renderSummaryCards(doc, y, {
    pageWidth,
    totalEmissions: input.totals.totalEmissions,
    cbamCost: input.totals.cbamCost,
    euEtsPrice: input.report.euEtsPrice,
    recordCount: input.totals.recordCount,
  });

  y = renderFacilityBreakdown(doc, y, input.facilityRows);
  y = renderMonthlyBreakdown(doc, y, input.monthlyRows);
  y = renderAttachments(doc, y, input.attachmentRows);

  if (input.period.isAnnual) {
    y = renderVerifier(doc, y, {
      pageWidth,
      verifierId: input.report.verifierId,
      verifierStatement: input.report.verifierStatement,
    });
  }

  y = renderInsights(doc, y, input.insights);
  renderMethodology(doc, y, { pageWidth });

  // Footer her sayfaya tek turda basılır (page count son tabloya bağlı).
  renderPageFooters(doc);
}

/**
 * Rapor için dosya adı üretir (route tarafı Content-Disposition için).
 */
export function buildCbamReportFilename(report: {
  id: string;
  year: number;
  quarter: number | null;
}, isAnnual: boolean): string {
  const shortId = report.id.slice(-6).toUpperCase();
  return isAnnual
    ? `CBAM_Yillik_Beyanname_${report.year}_${shortId}.pdf`
    : `CBAM_Rapor_${report.year}_Q${report.quarter}_${shortId}.pdf`;
}

// Re-export helper: month label lookup (route tarafında attachment period
// string'i oluştururken gerekir).
export { MONTH_LABELS };
