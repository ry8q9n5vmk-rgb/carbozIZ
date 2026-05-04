import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  canTransition,
  EMISSION_STATUSES,
  type EmissionStatus,
} from "@/lib/permissions";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, forbidden, notFound } from "@/lib/api-response";

/**
 * PATCH /api/emissions/:id/status
 * Body: { status: "DRAFT" | "PENDING" | "VERIFIED" | "REJECTED" }
 *
 * Geçişler rol bazlıdır; bkz. lib/permissions#allowedTransitions.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const body = await req.json().catch(() => ({}));
  const target = body?.status as EmissionStatus | undefined;
  if (!target || !EMISSION_STATUSES.includes(target)) {
    return badRequest("Geçersiz durum");
  }

  const record = await prisma.emissionRecord.findUnique({
    where: { id: params.id },
    include: { facility: { select: { companyId: true } } },
  });
  if (!record || record.facility.companyId !== g.companyId) {
    return notFound("Kayıt bulunamadı");
  }

  const current = record.status as EmissionStatus;
  if (current === target) {
    return ok(record);
  }
  if (!canTransition(current, target, g.session.user.role)) {
    return forbidden(`'${current}' → '${target}' geçişi için yetkiniz yok`);
  }

  const updated = await prisma.emissionRecord.update({
    where: { id: params.id },
    data: { status: target },
  });
  revalidateDashboard();
  return ok(updated);
}
