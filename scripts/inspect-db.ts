import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const companies = await prisma.company.findMany({
    include: { facilities: true, users: true },
  });
  console.log("=== Companies ===");
  for (const c of companies) {
    console.log(
      `• ${c.name} (id=${c.id}) EORI=${c.taxId ?? "—"} sector=${c.sector} plan=${c.plan}`
    );
    console.log(`  Users:`);
    for (const u of c.users) {
      console.log(`    - ${u.email} role=${u.role}`);
    }
    console.log(`  Facilities (${c.facilities.length}):`);
    for (const f of c.facilities) {
      console.log(`    - ${f.name} (${f.city})`);
    }
  }

  console.log("\n=== Emission Records ===");
  const records = await prisma.emissionRecord.findMany({
    include: { facility: true, entries: true },
  });
  console.log(`Total: ${records.length}`);
  for (const r of records.slice(0, 5)) {
    console.log(
      `  - ${r.year}/${r.month} facility=${r.facility?.name ?? "NULL"} entries=${r.entries.length}`
    );
  }

  console.log("\n=== Orphan Check ===");
  // Any users without companyId?
  const orphanUsers = await prisma.user.findMany({ where: { companyId: null } });
  console.log(`Users without companyId: ${orphanUsers.length}`);
  if (orphanUsers.length > 0) {
    orphanUsers.forEach((u) =>
      console.log(`  - ${u.email}`)
    );
  }
}

main()
  .catch((e) => {
    console.error("HATA:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
