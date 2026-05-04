import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import { isValidCbamGood } from "@/lib/cbam/is-valid-good";
import { requireAuth } from "@/lib/api-guard";
import { notFound } from "@/lib/api-response";
import { requireValidEori } from "@/lib/cbam/eori-guard";
import { flattenAttachments } from "@/lib/cbam/flatten-attachments";
import { aggregateByFacility } from "@/lib/aggregations/by-facility";
import { aggregateByMonth } from "@/lib/aggregations/monthly";
import {
  loadCbamReportContext,
  syncStaleReportTotals,
  loadStrategicInsights,
} from "@/lib/services/cbam-report";
import {
  buildCbamReportPdf,
  buildCbamReportFilename,
  MONTH_LABELS,
  type CbamReportInput,
} from "@/lib/pdf/cbam-report";

/**
 * GET /api/cbam/:id/pdf
 *
 * Thin handler — iş mantığı `lib/services/cbam-report.ts` servisinde,
 * görsel kurgu `lib/pdf/cbam-report/` modülünde.
 *
 *   1. Auth
 *   2. Context yükle (rapor + period + records + footprint + cost)
 *   3. EORI doğrula
 *   4. Stored toplam stale ise senkronize et
 *   5. Stratejik içgörüleri yükle (geçmiş yıl karşılaştırması dahil)
 *   6. Bölüm-özel satırları üret (aggregator + flatten helper'ları)
 *   7. `buildCbamReportPdf()` → bytes → Response
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  // --- 2. Context (servis katmanı) ---
  const ctx = await loadCbamReportContext(params.id, g.companyId);
  if (!ctx) return notFound("Rapor bulunamadi");
  const { report, period, records, footprint, estimatedCbamCost } = ctx;

  // --- 3. EORI zorunlu — resmi belgede eksik vergi no kabul etmiyoruz ---
  const eori = requireValidEori(report.company.taxId);
  if (!eori.ok) return eori.response;

  // --- 4. Stale stored toplamları sessizce senkronize et ---
  await syncStaleReportTotals(ctx);

  // goodsRecords PDF özetinde aktif kullanılmıyor ama CBAM XML tarafı
  // ile tutarlı kalmak için tutulur — iş kuralı değişirse tek yer burası.
  void records.filter(isValidCbamGood);

  // --- 5. Stratejik içgörüler (servis prev-year karşılaştırmasını yapar) ---
  const insights = await loadStrategicInsights(ctx);

  // --- 6a. Tesis bazında breakdown (tek-kaynak aggregator) ---
  const facilityRows = aggregateByFacility(records).map((f) => ({
    name: f.name,
    city: f.city,
    scope1: f.scope1,
    scope2: f.scope2,
    embedded: f.embedded,
  }));

  // --- 6b. Aylık breakdown (tek-kaynak aggregator + maliyet hesabı) ---
  const monthlyRows = aggregateByMonth(records, {
    startMonth: period.startMonth,
    endMonth: period.endMonth,
  }).map((m) => ({
    month: m.month,
    year: report.year,
    scope1: m.scope1,
    scope2: m.scope2,
    embedded: m.embedded,
    cost: m.total * report.euEtsPrice,
  }));

  // --- 6c. Attachment düzleştirme (tek-kaynak helper) ---
  const attachmentRows = flattenAttachments(records).map((a) => ({
    fileName: a.fileName,
    fileType: a.fileType,
    fileSize: a.fileSize,
    facilityName: a.facilityName,
    period: `${MONTH_LABELS[a.month - 1]} ${a.year}`,
    category: a.category,
  }));

  // --- 7. PDF derle ---
  const input: CbamReportInput = {
    report: {
      id: report.id,
      year: report.year,
      quarter: report.quarter,
      status: report.status,
      createdAt: report.createdAt,
      euEtsPrice: report.euEtsPrice,
      verifierId: report.verifierId,
      verifierStatement: report.verifierStatement,
      company: {
        name: report.company.name,
        sector: report.company.sector,
        country: report.company.country,
        taxId: report.company.taxId,
        city: report.company.city,
      },
    },
    period,
    totals: {
      totalEmissions: footprint.total,
      cbamCost: estimatedCbamCost,
      recordCount: records.length,
    },
    facilityRows,
    monthlyRows,
    attachmentRows,
    insights,
  };

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  buildCbamReportPdf(doc, input);

  const pdfBuffer = Buffer.from(doc.output("arraybuffer"));
  const filename = buildCbamReportFilename(report, period.isAnnual);

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": pdfBuffer.length.toString(),
    },
  });
}
