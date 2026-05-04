import { NextRequest, NextResponse } from "next/server";
import {
  buildCbamQuarterlyXml,
  buildCbamAnnualXml,
  cbamXmlFilename,
  isValidCbamGood,
} from "@/lib/cbam/xml";
import { requireAuth } from "@/lib/api-guard";
import { notFound } from "@/lib/api-response";
import { requireValidEori } from "@/lib/cbam/eori-guard";
import {
  loadCbamReportContext,
  syncStaleReportTotals,
} from "@/lib/services/cbam-report";

/**
 * GET /api/cbam/:id/xml — thin handler.
 *
 *   1. Auth
 *   2. Context (rapor + period + records + footprint + cost)
 *   3. EORI doğrula → geçersizse XML üretimi DURDURULUR
 *   4. Stale stored toplamlarını senkronize et (best-effort)
 *   5. cleanRecords filtresi (isValidCbamGood) — <CbamGood> bloğu için
 *   6. xmlContext shape → buildCbamQuarterly/AnnualXml
 *   7. Response: application/xml
 *
 * `aggregates` alanı KRITIK: tüm raw kayıtlardan hesaplanır → CN kodu
 * girilmemiş kayıtların Scope 3 gömülü emisyonu da XML toplamında görünür.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  // --- 2. Context (servis katmanı) ---
  const ctx = await loadCbamReportContext(params.id, g.companyId);
  if (!ctx) return notFound("Rapor bulunamadı");
  const { report, period, records, footprint, estimatedCbamCost } = ctx;
  const { isAnnual } = period;

  // --- 3. EORI guard ---
  const eori = requireValidEori(report.company.taxId);
  if (!eori.ok) return eori.response;

  // --- 4. Stale toplamlarını senkronize et ---
  await syncStaleReportTotals(ctx);

  // --- 5. <CbamGood> ürün listesi için clean record filtresi.
  // İKI SET kullanırız: rawRecords → aggregate (Scope 3 düşmesin),
  // cleanRecords → ürün bloğu (CN+üretim doğrulamadan geçenler).
  const cleanRecords = records.filter(isValidCbamGood);

  // --- 6. XML context ---
  const xmlContext = {
    report: {
      id: report.id,
      year: report.year,
      quarter: isAnnual ? null : report.quarter,
      reportType: isAnnual ? ("ANNUAL" as const) : ("QUARTERLY" as const),
      totalEmbeddedEmissions: footprint.total,
      estimatedCbamCost,
      euEtsPrice: report.euEtsPrice,
      status: report.status,
      verifierId: report.verifierId,
      verifierStatement: report.verifierStatement,
      createdAt: report.createdAt,
    },
    company: {
      name: report.company.name,
      sector: report.company.sector,
      taxId: report.company.taxId,
      country: report.company.country,
      city: report.company.city,
    },
    aggregates: {
      scope1: footprint.scope1,
      scope2: footprint.scope2,
      scope3: footprint.scope3,
      total: footprint.total,
      productionTons: footprint.productionTons,
      unattributedScope3: footprint.unattributedScope3,
    },
    records: cleanRecords.map((r) => ({
      id: r.id,
      year: r.year,
      month: r.month,
      productionTons: r.productionTons ?? 0,
      productCnCode: r.productCnCode,
      scope1Total: r.scope1Total,
      scope2Total: r.scope2Total,
      embeddedTotal: r.embeddedTotal ?? 0,
      facility: {
        name: r.facility.name,
        city: r.facility.city ?? null,
      },
      entries: r.entries.map((e) => ({
        id: e.id,
        category: e.category,
        scope: e.scope,
        quantity: e.quantity,
        unit: e.unit,
        emissionFactor: e.emissionFactor,
        calculatedEmission: e.calculatedEmission,
        attachments: e.attachments,
      })),
    })),
  };

  const xml = isAnnual
    ? buildCbamAnnualXml(xmlContext)
    : buildCbamQuarterlyXml(xmlContext);

  const filename = cbamXmlFilename(
    report.year,
    report.quarter,
    report.id,
    isAnnual ? "ANNUAL" : "QUARTERLY"
  );

  // NOT: XML binary/text döner; JSON envelope kullanılmaz.
  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
