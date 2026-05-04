import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeFootprintTotals,
  computeEstimatedCbamCost,
} from "@/lib/emission-totals";
import { revalidateDashboard } from "@/lib/revalidate";
import { getReportPeriod } from "@/lib/cbam-period";
import { round2 } from "@/lib/utils";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, fail } from "@/lib/api-response";
import { requireValidEori } from "@/lib/cbam/eori-guard";
import { detectReportRefreshState } from "@/lib/cbam/refresh-detection";

/**
 * CBAM rapor dönem mantığı:
 *
 *   • year <= 2025 → Geçiş Dönemi (Transitional): ÇEYREKLİK raporlama (Q1..Q4).
 *   • year >= 2026 → Kesin Dönem (Definitive): YILLIK BEYANNAME.
 *
 * AB Regülasyon Referansı: Commission Implementing Regulation (EU) 2023/1773
 * madde 8 çeyreklik raporlamayı yalnızca 2023-10-01 ile 2025-12-31 arası için
 * zorunlu kılar. 2026 itibarıyla definitive regime yıllık beyannameye geçer.
 *
 * Dönem penceresi hesaplama tek bir yerden (`lib/cbam-period.ts`) yönetilir.
 * `reportType` alanı DB'de denormalize tutulur ama bu route asla onu yıl/quarter
 * çıkarımı için OKUMAZ — sadece WRITE ederken `getReportPeriod()`'dan türetir.
 */

export async function GET() {
  const g = await requireAuth();
  if (!g.ok) return g.response;
  const companyId = g.companyId;

  const reports = await prisma.cbamReport.findMany({
    where: { companyId },
    orderBy: [{ year: "desc" }, { quarter: "desc" }],
  });

  if (reports.length === 0) {
    return ok([]);
  }

  // PERFORMANS: Önceden her rapor için ayrı bir findMany çağrılıyordu (N+1).
  // Şimdi tek bir sorguyla raporların içerdiği tüm yılların emisyon kayıtlarını
  // çekip bellekte dönem penceresine göre filtreliyoruz.
  const years = Array.from(new Set(reports.map((r) => r.year)));
  const allRecords = await prisma.emissionRecord.findMany({
    where: {
      facility: { companyId },
      year: { in: years },
    },
    select: {
      year: true,
      month: true,
      scope1Total: true,
      scope2Total: true,
      embeddedTotal: true,
      productionTons: true,
      productCnCode: true,
      updatedAt: true,
    },
  });

  // Her rapor için stored↔live karşılaştırması — tek-kaynak helper
  // (`lib/cbam/refresh-detection.ts`). Önceden 25 satırlık inline mantık vardı.
  const enriched = reports.map((r) => ({
    ...r,
    ...detectReportRefreshState(r, allRecords),
  }));

  return ok(enriched);
}

export async function POST(req: NextRequest) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const body = await req.json();
  const yearNum = Number(body.year);
  const euEtsPrice = Number(body.euEtsPrice);

  if (!Number.isFinite(yearNum) || yearNum < 2020 || yearNum > 2100) {
    return badRequest("Geçersiz yıl");
  }
  if (!Number.isFinite(euEtsPrice) || euEtsPrice <= 0) {
    return badRequest("Geçersiz AB ETS fiyatı");
  }

  // --- Rapor statüsü (Taslak vs Submit) -----------------------------------
  const rawStatus = String(body.status ?? "DRAFT").toUpperCase();
  if (!["DRAFT", "SUBMITTED"].includes(rawStatus)) {
    return badRequest("Geçersiz durum — DRAFT veya SUBMITTED olmalı");
  }
  const status: "DRAFT" | "SUBMITTED" = rawStatus as "DRAFT" | "SUBMITTED";

  // --- Doğrulayıcı (Verifier) ---------------------------------------------
  const verifierIdRaw = body.verifierId ? String(body.verifierId).trim() : "";
  const verifierStatementRaw = body.verifierStatement
    ? String(body.verifierStatement).trim()
    : "";
  // Boş string → null olarak kaydet (XML'de VerifiedByAccreditedVerifier=false olur)
  const verifierId = verifierIdRaw || null;
  const verifierStatement = verifierStatementRaw || null;

  // --- EORI validasyonu (tek-kaynak: lib/cbam/eori-guard) -----------------
  // AB portalı sahte/sıfır EORI ile gelen raporu reddeder; bu nedenle rapor
  // üretimine başlamadan önce şirketin kayıtlı taxId'sini (EORI) doğrularız.
  const company = await prisma.company.findUnique({
    where: { id: g.companyId },
    select: { taxId: true, name: true },
  });
  const eori = requireValidEori(company?.taxId);
  if (!eori.ok) return eori.response;

  // --- Dönem penceresi (tek kaynak: getReportPeriod) ----------------------
  // Çeyreklik için body'den gelen `quarter`'ı 1-4 aralığında doğrula.
  // Yıllık (2026+) ise quarter null'lanır.
  const isAnnual = yearNum >= 2026;
  let quarter: number | null = null;
  if (!isAnnual) {
    const q = Number(body.quarter);
    if (!Number.isInteger(q) || q < 1 || q > 4) {
      return badRequest("Çeyreklik rapor için geçerli çeyrek (1-4) gerekli");
    }
    quarter = q;
  }
  const reportType: "QUARTERLY" | "ANNUAL" = isAnnual ? "ANNUAL" : "QUARTERLY";
  const { startMonth, endMonth } = getReportPeriod({ year: yearNum, quarter });

  // Kesin Dönem (2026+) submit: doğrulayıcı bilgileri zorunludur.
  if (status === "SUBMITTED" && isAnnual) {
    if (!verifierId || !verifierStatement) {
      return badRequest(
        "Kesin Dönem (2026+) yıllık beyannamesini göndermek için Denetçi ID ve Denetçi Beyanı zorunludur.",
        { field: "verifier" }
      );
    }
  }

  // Aynı döneme ait tekrar raporu engelle
  const existing = await prisma.cbamReport.findFirst({
    where: {
      companyId: g.companyId,
      year: yearNum,
      quarter: isAnnual ? null : quarter,
    },
  });
  if (existing) {
    return fail(
      isAnnual
        ? `${yearNum} yılı için yıllık beyanname zaten mevcut`
        : `${yearNum} Q${quarter} raporu zaten mevcut`,
      409
    );
  }

  const rawRecords = await prisma.emissionRecord.findMany({
    where: {
      facility: { companyId: g.companyId },
      year: yearNum,
      month: { gte: startMonth, lte: endMonth },
    },
  });

  // Tek gerçek kaynak (src/lib/emission-totals.ts) — dashboard, AI, simulator,
  // PDF, XML ve burası (rapor oluşturma) hepsi aynı fonksiyonu kullanır.
  // Böylece yeni oluşturulan raporun totalEmbeddedEmissions'ı dashboardtaki
  // "Toplam Emisyon" ile birebir aynı olur.
  const footprint = computeFootprintTotals(rawRecords);
  const totalEmbeddedEmissions = footprint.total;
  const estimatedCbamCost = computeEstimatedCbamCost(footprint, euEtsPrice);

  const report = await prisma.cbamReport.create({
    data: {
      companyId: g.companyId,
      year: yearNum,
      quarter, // null for ANNUAL
      reportType,
      totalEmbeddedEmissions: round2(totalEmbeddedEmissions),
      estimatedCbamCost: round2(estimatedCbamCost),
      euEtsPrice,
      status,
      verifierId,
      verifierStatement,
    },
  });

  revalidateDashboard();
  return ok(report);
}
