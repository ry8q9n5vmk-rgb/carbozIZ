import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { ROLES, type Role } from "@/lib/permissions";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, fail, notFound } from "@/lib/api-response";

/**
 * GET /api/users
 * Şirketteki tüm kullanıcıları (admin + user + auditor) listeler.
 * Sadece ADMIN erişebilir.
 */
export async function GET() {
  const g = await requireAuth({ manageUsers: true });
  if (!g.ok) return g.response;

  const users = await prisma.user.findMany({
    where: { companyId: g.companyId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return ok(users);
}

/**
 * POST /api/users
 * Body: { email, name, password, role }
 * Yönetici yeni bir USER veya AUDITOR hesabı oluşturur.
 * Yeni kullanıcı otomatik olarak aynı şirkete bağlanır.
 */
export async function POST(req: NextRequest) {
  const g = await requireAuth({ manageUsers: true });
  if (!g.ok) return g.response;

  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim().toLowerCase();
  const name = String(body?.name ?? "").trim();
  const password = String(body?.password ?? "");
  const role = body?.role as Role | undefined;

  if (!email || !name || !password) {
    return badRequest("E-posta, ad ve parola zorunludur");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return badRequest("Geçersiz e-posta adresi");
  }
  if (password.length < 8) {
    return badRequest("Parola en az 8 karakter olmalı");
  }
  // Yönetici sadece USER veya AUDITOR oluşturabilir; ikinci bir ADMIN yaratmasını engelliyoruz.
  if (!role || !ROLES.includes(role) || role === "ADMIN") {
    return badRequest("Geçersiz rol (yalnızca USER veya AUDITOR)");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return fail("Bu e-posta zaten kayıtlı", 409);
  }

  const company = await prisma.company.findUnique({
    where: { id: g.companyId },
    select: { name: true },
  });
  if (!company) {
    return notFound("Şirket bulunamadı");
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      password: hashed,
      role,
      companyId: g.companyId,
      companyName: company.name,
    },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });

  // Ekipteki kullanıcı listesi (Ayarlar sayfası) RSC tarafında cached render
  // olduğu için revalidate şart — aksi halde yeni eklenen denetçi hemen
  // görünmez.
  revalidateDashboard();
  return ok(user);
}
