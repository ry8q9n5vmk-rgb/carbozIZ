import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { isAdmin } from "@/lib/permissions";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, forbidden } from "@/lib/api-response";

export async function GET() {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const userId = g.session.user.id;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, companyName: true, role: true, companyId: true },
  });

  let company = null;
  if (user?.companyId) {
    company = await prisma.company.findUnique({ where: { id: user.companyId } });
  }

  const factors = await prisma.emissionFactor.findMany({ where: { isActive: true } });

  return ok({ user, company, factors });
}

export async function PUT(req: NextRequest) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const body = await req.json();
  const { type } = body;

  if (type === "company") {
    // Şirket bilgilerini sadece ADMIN düzenleyebilir.
    if (!isAdmin(g.session.user.role)) {
      return forbidden("Şirket bilgilerini yalnızca yönetici düzenleyebilir");
    }
    await prisma.company.update({
      where: { id: g.companyId },
      data: { name: body.name, city: body.city, taxId: body.taxId },
    });
  } else if (type === "profile") {
    const updateData: { name?: string; password?: string } = { name: body.name };
    if (body.password) {
      updateData.password = await bcrypt.hash(body.password, 10);
    }
    await prisma.user.update({ where: { id: g.session.user.id }, data: updateData });
  }

  revalidateDashboard();
  return ok({ updated: true });
}
