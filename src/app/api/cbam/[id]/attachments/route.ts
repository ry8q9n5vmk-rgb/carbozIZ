import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getReportPeriod } from "@/lib/cbam-period";
import { requireAuth } from "@/lib/api-guard";
import { ok, notFound } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const report = await prisma.cbamReport.findUnique({ where: { id: params.id } });
  if (!report || report.companyId !== g.companyId) {
    return notFound("Rapor bulunamadı");
  }

  // Not: Daha önce bu route `report.reportType === "ANNUAL"` kontrolü kullanıyordu;
  // diğer route'lar ise `year >= 2026`. Eski DB kayıtlarında reportType stale
  // olduğu için yanlış dönem penceresi çekebiliyordu. Artık tek helper.
  const { startMonth, endMonth } = getReportPeriod(report);

  const attachments = await prisma.attachment.findMany({
    where: {
      emissionEntry: {
        emissionRecord: {
          facility: { companyId: g.companyId },
          year: report.year,
          month: { gte: startMonth, lte: endMonth },
        },
      },
    },
    orderBy: { uploadedAt: "desc" },
    include: {
      emissionEntry: {
        select: {
          id: true,
          category: true,
          scope: true,
          quantity: true,
          unit: true,
          emissionRecord: {
            select: {
              year: true,
              month: true,
              facility: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  return ok(attachments);
}
