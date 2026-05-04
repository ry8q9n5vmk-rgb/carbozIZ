import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, forbidden, notFound } from "@/lib/api-response";

/**
 * DELETE /api/users/:id
 * Yönetici, şirketindeki bir USER veya AUDITOR hesabını siler.
 * ADMIN hesabı bu endpoint üzerinden silinemez (kendini ya da başka adminleri).
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth({ manageUsers: true });
  if (!g.ok) return g.response;

  if (params.id === g.session.user.id) {
    return badRequest("Kendi hesabınızı silemezsiniz");
  }

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target || target.companyId !== g.companyId) {
    return notFound("Kullanıcı bulunamadı");
  }
  if (target.role === "ADMIN") {
    return forbidden("Yönetici hesabı bu arayüzden silinemez");
  }

  await prisma.user.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
