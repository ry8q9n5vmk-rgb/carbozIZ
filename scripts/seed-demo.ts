/**
 * Demo veri tohumlayıcı — tanıtım/sunum için.
 *
 * Yaptıkları:
 *   1. Admin kullanıcının şirketini bulur.
 *   2. Şirketin EORI (taxId) alanı boşsa geçerli bir demo EORI yazar
 *      → CBAM PDF/XML üretimi çalışsın.
 *   3. İki tesis ekler (yoksa): İzmir Çelik + Bursa Alüminyum.
 *
 * Emisyon kayıtları KASITLI olarak boş bırakılır — kullanıcı bunları
 * `demo/emisyon-verileri-2025-Q1.csv` dosyasını içe aktararak ekler
 * (import wizard'ı canlı göstermek için).
 *
 * Kullanım:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/seed-demo.ts [adminEmail]
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.argv[2] || "buraksaritas1436@gmail.com")
    .trim()
    .toLowerCase();

  const admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!admin?.companyId) {
    console.error(`HATA: ${adminEmail} kullanıcısı veya şirketi bulunamadı.`);
    process.exit(1);
  }

  const company = await prisma.company.findUnique({
    where: { id: admin.companyId },
  });
  if (!company) {
    console.error("HATA: Şirket bulunamadı.");
    process.exit(1);
  }
  console.log(`✓ Şirket: ${company.name}`);

  // 1) EORI / taxId — CBAM rapor üretimi için zorunlu.
  if (!company.taxId || company.taxId.trim() === "") {
    await prisma.company.update({
      where: { id: company.id },
      data: { taxId: "TR1234567890123", city: company.city || "İzmir" },
    });
    console.log("✓ Şirket EORI ayarlandı: TR1234567890123");
  } else {
    console.log(`✓ Şirket EORI zaten var: ${company.taxId}`);
  }

  // 2) Tesisler
  const facilities = [
    {
      name: "İzmir Çelik Tesisi",
      city: "İzmir",
      description: "Sıcak haddelenmiş yassı çelik üretimi (CN 7208)",
    },
    {
      name: "Bursa Alüminyum Tesisi",
      city: "Bursa",
      description: "Birincil alüminyum külçe ve profil üretimi (CN 7601)",
    },
  ];

  for (const f of facilities) {
    const existing = await prisma.facility.findFirst({
      where: { companyId: company.id, name: f.name },
    });
    if (existing) {
      console.log(`• Tesis zaten var: ${f.name}`);
      continue;
    }
    await prisma.facility.create({
      data: { ...f, companyId: company.id },
    });
    console.log(`✓ Tesis oluşturuldu: ${f.name}`);
  }

  console.log("\n✅ Demo tohumlama tamamlandı.");
  console.log("   Sonraki adım: demo/emisyon-verileri-2025-Q1.csv dosyasını");
  console.log("   Emisyonlar → Toplu İçe Aktar ekranından yükleyin.");
}

main()
  .catch((e) => {
    console.error("HATA:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
