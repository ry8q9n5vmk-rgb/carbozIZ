import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, notFound } from "@/lib/api-response";
import { recalcReportTotals } from "@/lib/services/cbam-report";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const body = await req.json();
  // Legacy FINAL → yeni SUBMITTED statüsüne eşlenir.
  const rawStatus: string | undefined = body.status;
  const normalizedStatus =
    rawStatus === "FINAL" ? "SUBMITTED" : rawStatus;

  if (
    normalizedStatus &&
    !["DRAFT", "SUBMITTED"].includes(normalizedStatus)
  ) {
    return badRequest("Geçersiz durum");
  }

  const report = await prisma.cbamReport.findUnique({
    where: { id: params.id },
  });

  if (!report || report.companyId !== g.companyId) {
    return notFound("Rapor bulunamadı");
  }

  // Update payload'ı önce topla; doğrulamayı bu payload ile birlikte yap.
  const updateData: Record<string, unknown> = {};
  if (normalizedStatus) updateData.status = normalizedStatus;

  // verifier alanları: body'de gelenleri al, yoksa DB değerini koru.
  let effectiveVerifierId: string | null = report.verifierId;
  let effectiveVerifierStatement: string | null = report.verifierStatement;
  if (typeof body.verifierId === "string") {
    const v = body.verifierId.trim();
    effectiveVerifierId = v || null;
    updateData.verifierId = effectiveVerifierId;
  }
  if (typeof body.verifierStatement === "string") {
    const v = body.verifierStatement.trim();
    effectiveVerifierStatement = v || null;
    updateData.verifierStatement = effectiveVerifierStatement;
  }

  // SUBMITTED'e geçerken yıllık rapor için doğrulayıcı zorunluluğu.
  // KRITIK: DB'deki eski değere değil, bu request'ten sonra oluşacak
  // efektif değere bakıyoruz — aksi halde aynı istekte gönderilen
  // yeni verifierId görülmeden reddedilir.
  if (normalizedStatus === "SUBMITTED" && report.year >= 2026) {
    if (!effectiveVerifierId || !effectiveVerifierStatement) {
      return badRequest(
        "Kesin Dönem raporunu göndermek için Denetçi ID ve Denetçi Beyanı gereklidir.",
        { field: "verifier" }
      );
    }
  }

  // "Raporu Yenile" akışı: emisyon kayıtları değiştiğinde kullanıcı CBAM
  // sekmesinden yenileme tetikleyebilir. Body'de `recalc: true` geldiyse
  // servis dönem penceresindeki canlı emisyon kayıtları üzerinden
  // toplamları yeniden hesaplar (tek-kaynak: cbam-report servisi).
  if (body.recalc === true) {
    const recalc = await recalcReportTotals({
      year: report.year,
      quarter: report.quarter,
      companyId: g.companyId,
      euEtsPrice: report.euEtsPrice,
    });
    updateData.totalEmbeddedEmissions = recalc.totalEmbeddedEmissions;
    updateData.estimatedCbamCost = recalc.estimatedCbamCost;
  }

  const updated = await prisma.cbamReport.update({
    where: { id: params.id },
    data: updateData,
  });

  revalidateDashboard();
  return ok(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const report = await prisma.cbamReport.findUnique({
    where: { id: params.id },
  });

  if (!report || report.companyId !== g.companyId) {
    return notFound("Rapor bulunamadı");
  }

  await prisma.cbamReport.delete({ where: { id: params.id } });
  revalidateDashboard();
  return ok({ deleted: true });
}
