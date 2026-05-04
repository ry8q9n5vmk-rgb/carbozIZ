import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.emissionEntry.deleteMany();
  await prisma.emissionRecord.deleteMany();
  await prisma.cbamReport.deleteMany();
  await prisma.facility.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();
  await prisma.emissionFactor.deleteMany();

  // Emission Factors
  const factors = [
    { category: "NATURAL_GAS", fuelType: "Doğalgaz", unit: "M3", factor: 2.02, source: "IPCC", region: "TR", year: 2025 },
    { category: "DIESEL", fuelType: "Dizel", unit: "LITER", factor: 2.68, source: "IPCC", region: "TR", year: 2025 },
    { category: "FUEL_OIL", fuelType: "Fuel Oil", unit: "KG", factor: 3.15, source: "IPCC", region: "TR", year: 2025 },
    { category: "LPG", fuelType: "LPG", unit: "LITER", factor: 1.51, source: "IPCC", region: "TR", year: 2025 },
    { category: "COAL", fuelType: "Kömür", unit: "KG", factor: 2.42, source: "IPCC", region: "TR", year: 2025 },
    { category: "ELECTRICITY", fuelType: "Elektrik", unit: "KWH", factor: 0.44, source: "TEİAŞ", region: "TR", year: 2025 },
    { category: "STEAM", fuelType: "Buhar", unit: "KWH", factor: 0.07, source: "IPCC", region: "TR", year: 2025 },
  ];

  for (const f of factors) {
    await prisma.emissionFactor.create({ data: f });
  }

  // Company
  const company = await prisma.company.create({
    data: {
      name: "Anadolu Çelik A.Ş.",
      sector: "STEEL",
      taxId: "1234567890",
      city: "İskenderun",
      country: "TR",
    },
  });

  // Demo user
  const hashedPassword = await bcrypt.hash("demo123", 10);
  await prisma.user.create({
    data: {
      email: "demo@carboniz.com",
      password: hashedPassword,
      name: "Demo Kullanıcı",
      companyName: "Anadolu Çelik A.Ş.",
      role: "ADMIN",
      companyId: company.id,
    },
  });

  // Facilities
  const iskenderun = await prisma.facility.create({
    data: { companyId: company.id, name: "İskenderun Fabrikası", city: "İskenderun", description: "Ana üretim tesisi" },
  });
  const gebze = await prisma.facility.create({
    data: { companyId: company.id, name: "Gebze Tesisi", city: "Gebze", description: "İkincil işleme tesisi" },
  });

  // Helper: create emission records for 12 months
  const iskenderunData = [
    { month: 1, gas: 450000, elec: 2800000, diesel: 35000 },
    { month: 2, gas: 420000, elec: 2600000, diesel: 32000 },
    { month: 3, gas: 480000, elec: 3000000, diesel: 38000 },
    { month: 4, gas: 460000, elec: 2900000, diesel: 36000 },
    { month: 5, gas: 500000, elec: 3100000, diesel: 40000 },
    { month: 6, gas: 520000, elec: 3200000, diesel: 42000 },
    { month: 7, gas: 510000, elec: 3150000, diesel: 41000 },
    { month: 8, gas: 490000, elec: 3050000, diesel: 39000 },
    { month: 9, gas: 470000, elec: 2950000, diesel: 37000 },
    { month: 10, gas: 450000, elec: 2800000, diesel: 35000 },
    { month: 11, gas: 440000, elec: 2750000, diesel: 34000 },
    { month: 12, gas: 430000, elec: 2700000, diesel: 33000 },
  ];

  const gebzeData = [
    { month: 1, gas: 220000, elec: 1500000, diesel: 18000 },
    { month: 2, gas: 210000, elec: 1400000, diesel: 17000 },
    { month: 3, gas: 240000, elec: 1600000, diesel: 20000 },
    { month: 4, gas: 230000, elec: 1550000, diesel: 19000 },
    { month: 5, gas: 250000, elec: 1650000, diesel: 21000 },
    { month: 6, gas: 260000, elec: 1700000, diesel: 22000 },
    { month: 7, gas: 255000, elec: 1680000, diesel: 21500 },
    { month: 8, gas: 245000, elec: 1620000, diesel: 20500 },
    { month: 9, gas: 235000, elec: 1580000, diesel: 19500 },
    { month: 10, gas: 225000, elec: 1520000, diesel: 18500 },
    { month: 11, gas: 215000, elec: 1450000, diesel: 17500 },
    { month: 12, gas: 210000, elec: 1420000, diesel: 17000 },
  ];

  async function createRecords(facilityId: string, data: typeof iskenderunData) {
    for (const d of data) {
      const gasEmission = (d.gas * 2.02) / 1000;
      const elecEmission = (d.elec * 0.44) / 1000;
      const dieselEmission = (d.diesel * 2.68) / 1000;
      const scope1 = gasEmission + dieselEmission;
      const scope2 = elecEmission;

      await prisma.emissionRecord.create({
        data: {
          facilityId,
          year: 2025,
          month: d.month,
          scope1Total: Math.round(scope1 * 100) / 100,
          scope2Total: Math.round(scope2 * 100) / 100,
          status: d.month <= 6 ? "VERIFIED" : "DRAFT",
          entries: {
            create: [
              {
                category: "NATURAL_GAS",
                scope: "SCOPE_1",
                quantity: d.gas,
                unit: "M3",
                emissionFactor: 2.02,
                calculatedEmission: Math.round(gasEmission * 100) / 100,
              },
              {
                category: "ELECTRICITY",
                scope: "SCOPE_2",
                quantity: d.elec,
                unit: "KWH",
                emissionFactor: 0.44,
                calculatedEmission: Math.round(elecEmission * 100) / 100,
              },
              {
                category: "DIESEL",
                scope: "SCOPE_1",
                quantity: d.diesel,
                unit: "LITER",
                emissionFactor: 2.68,
                calculatedEmission: Math.round(dieselEmission * 100) / 100,
              },
            ],
          },
        },
      });
    }
  }

  await createRecords(iskenderun.id, iskenderunData);
  await createRecords(gebze.id, gebzeData);

  // CBAM Reports
  // Q1: Jan-Mar totals
  const q1Emissions = iskenderunData.slice(0, 3).reduce((sum, d) => {
    return sum + (d.gas * 2.02 + d.diesel * 2.68) / 1000 + (d.elec * 0.44) / 1000;
  }, 0) + gebzeData.slice(0, 3).reduce((sum, d) => {
    return sum + (d.gas * 2.02 + d.diesel * 2.68) / 1000 + (d.elec * 0.44) / 1000;
  }, 0);

  const q2Emissions = iskenderunData.slice(3, 6).reduce((sum, d) => {
    return sum + (d.gas * 2.02 + d.diesel * 2.68) / 1000 + (d.elec * 0.44) / 1000;
  }, 0) + gebzeData.slice(3, 6).reduce((sum, d) => {
    return sum + (d.gas * 2.02 + d.diesel * 2.68) / 1000 + (d.elec * 0.44) / 1000;
  }, 0);

  await prisma.cbamReport.create({
    data: {
      companyId: company.id,
      year: 2025,
      quarter: 1,
      totalEmbeddedEmissions: Math.round(q1Emissions * 100) / 100,
      estimatedCbamCost: Math.round(q1Emissions * 85 * 100) / 100,
      euEtsPrice: 85,
      status: "FINAL",
    },
  });

  await prisma.cbamReport.create({
    data: {
      companyId: company.id,
      year: 2025,
      quarter: 2,
      totalEmbeddedEmissions: Math.round(q2Emissions * 100) / 100,
      estimatedCbamCost: Math.round(q2Emissions * 88 * 100) / 100,
      euEtsPrice: 88,
      status: "DRAFT",
    },
  });

  console.log("Seed data created successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
