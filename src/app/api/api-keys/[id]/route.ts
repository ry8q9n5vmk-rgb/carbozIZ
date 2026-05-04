import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api-guard";
import { ok, notFound } from "@/lib/api-response";

/**
 * Revoke (soft delete) — anahtar DB'den silinmez, sadece `revokedAt` set edilir.
 * Böylece geçmiş ImportJob kayıtları `createdBy=erp:<id>` referansını korur.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const g = await requireAuth({ manageUsers: true });
  if (!g.ok) return g.response;

  const existing = await prisma.apiKey.findUnique({
    where: { id: params.id },
    select: { id: true, companyId: true, revokedAt: true },
  });
  if (!existing || existing.companyId !== g.companyId) {
    return notFound("Anahtar bulunamadı");
  }
  if (existing.revokedAt) {
    return ok({ alreadyRevoked: true });
  }

  await prisma.apiKey.update({
    where: { id: params.id },
    data: { revokedAt: new Date() },
  });

  return ok({ revoked: true });
}
