/**
 * Admin hesabı oluşturma script'i.
 *
 * Kullanım:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/create-admin.ts \
 *     <email> <password> [adSoyad] [şirketAdı]
 *
 * Var olan şirketi (ilk Company) kullanır; hiç şirket yoksa yenisini açar.
 * E-posta zaten kayıtlıysa sadece parolayı + rolü ADMIN olarak günceller.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [email, password, name, companyName] = process.argv.slice(2);

  if (!email || !password) {
    console.error("Kullanım: create-admin.ts <email> <password> [ad] [şirket]");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("HATA: Parola en az 8 karakter olmalı.");
    process.exit(1);
  }

  // İlk şirketi bul; yoksa oluştur.
  let company = await prisma.company.findFirst();
  if (!company) {
    company = await prisma.company.create({
      data: {
        name: companyName || "CarbonIZ A.Ş.",
        sector: "STEEL",
        country: "TR",
        plan: "ENTERPRISE",
      },
    });
    console.log(`✓ Yeni şirket oluşturuldu: ${company.name}`);
  } else {
    console.log(`✓ Mevcut şirket kullanılıyor: ${company.name}`);
  }

  const hashed = await bcrypt.hash(password, 10);
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    await prisma.user.update({
      where: { email: normalizedEmail },
      data: { password: hashed, role: "ADMIN" },
    });
    console.log(`✓ Var olan kullanıcı güncellendi (parola + ADMIN): ${normalizedEmail}`);
  } else {
    await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashed,
        name: name || "Yönetici",
        companyName: company.name,
        role: "ADMIN",
        companyId: company.id,
      },
    });
    console.log(`✓ Yeni admin oluşturuldu: ${normalizedEmail}`);
  }

  console.log("\n--- GİRİŞ BİLGİLERİ ---");
  console.log(`E-posta : ${normalizedEmail}`);
  console.log(`Parola  : ${password}`);
  console.log("-----------------------");
}

main()
  .catch((e) => {
    console.error("HATA:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
