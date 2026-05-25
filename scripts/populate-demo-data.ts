/**
 * Demo hesabını "halihazırda kullanılıyor" görünümüne kavuşturur.
 *
 * Üretilenler (CarbonIZ A.Ş. şirketine):
 *   • 2024 tam yıl (12 ay × 2 tesis × 5 entry) — hepsi VERIFIED
 *   • 2025 Q1 (Oca-Mar) — VERIFIED
 *   • 2025 Q2 (Nis-Haz) — PENDING (onay bekliyor)
 *   • 2025 Q3 (Tem-Eyl) — DRAFT (taslak)
 *   • 3 CBAM raporu: 2024 Q4 SUBMITTED, 2025 Q1 SUBMITTED, 2025 Q2 DRAFT
 *   • 1 manuel ImportJob log'u (geçmiş aktivite izi)
 *
 * Idempotent: eğer şirkette herhangi bir emisyon kaydı varsa hiçbir şey yapmaz
 * (tekrar çalıştırma kazaen veri çoğaltmaz).
 *
 * Kullanım:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/populate-demo-data.ts
 *   # veya reset için:
 *   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/populate-demo-data.ts --reset
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// --- Deterministik rastgele (her çalıştırmada aynı sayılar) ---
let seed = 42;
function rand(): number {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
}
function randBetween(min: number, max: number, dec = 0): number {
  const v = min + rand() * (max - min);
  const m = Math.pow(10, dec);
  return Math.round(v * m) / m;
}
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// --- Scope-aware emisyon hesabı (api/emissions ile aynı mantık) ---
function computeEmission(scope: string, quantity: number, factor: number): number {
  if (scope === "SCOPE_3_EMBEDDED") return quantity * factor;
  return (quantity * factor) / 1000;
}

// --- Tesis tipine göre entry şablonları ---
interface EntryTemplate {
  category: string;
  scope: "SCOPE_1" | "SCOPE_2" | "SCOPE_3_EMBEDDED";
  unit: string;
  emissionFactor: number;
  qtyMin: number;
  qtyMax: number;
}

const STEEL_TEMPLATES: EntryTemplate[] = [
  { category: "NATURAL_GAS", scope: "SCOPE_1", unit: "M3", emissionFactor: 2.02, qtyMin: 35000, qtyMax: 50000 },
  { category: "ELECTRICITY", scope: "SCOPE_2", unit: "KWH", emissionFactor: 0.44, qtyMin: 280000, qtyMax: 340000 },
  { category: "COAL", scope: "SCOPE_1", unit: "KG", emissionFactor: 2.42, qtyMin: 70000, qtyMax: 90000 },
  { category: "RAW_IRON_ORE", scope: "SCOPE_3_EMBEDDED", unit: "TON", emissionFactor: 0.20, qtyMin: 1600, qtyMax: 2000 },
  { category: "RAW_COKE", scope: "SCOPE_3_EMBEDDED", unit: "TON", emissionFactor: 3.20, qtyMin: 350, qtyMax: 450 },
];

const ALUMINUM_TEMPLATES: EntryTemplate[] = [
  { category: "NATURAL_GAS", scope: "SCOPE_1", unit: "M3", emissionFactor: 2.02, qtyMin: 22000, qtyMax: 30000 },
  { category: "ELECTRICITY", scope: "SCOPE_2", unit: "KWH", emissionFactor: 0.44, qtyMin: 800000, qtyMax: 950000 },
  { category: "RAW_ALUMINA", scope: "SCOPE_3_EMBEDDED", unit: "TON", emissionFactor: 1.50, qtyMin: 1100, qtyMax: 1300 },
  { category: "RAW_ALUMINUM_INGOT", scope: "SCOPE_3_EMBEDDED", unit: "TON", emissionFactor: 16.50, qtyMin: 150, qtyMax: 200 },
];

interface FacilityConfig {
  name: string;
  templates: EntryTemplate[];
  productionMin: number;
  productionMax: number;
  cnCode: string;
}

const FACILITY_CONFIGS: Record<string, FacilityConfig> = {
  "İzmir Çelik Tesisi": {
    name: "İzmir Çelik Tesisi",
    templates: STEEL_TEMPLATES,
    productionMin: 1300,
    productionMax: 1700,
    cnCode: "7208",
  },
  "Bursa Alüminyum Tesisi": {
    name: "Bursa Alüminyum Tesisi",
    templates: ALUMINUM_TEMPLATES,
    productionMin: 550,
    productionMax: 700,
    cnCode: "7601",
  },
};

// Dönemler: (year, month, status)
function buildPeriods(): Array<{ year: number; month: number; status: string }> {
  const periods: Array<{ year: number; month: number; status: string }> = [];

  // 2024 tüm yıl → VERIFIED
  for (let m = 1; m <= 12; m++) {
    periods.push({ year: 2024, month: m, status: "VERIFIED" });
  }
  // 2025 Q1 → VERIFIED
  for (let m = 1; m <= 3; m++) {
    periods.push({ year: 2025, month: m, status: "VERIFIED" });
  }
  // 2025 Q2 → PENDING (onay bekliyor)
  for (let m = 4; m <= 6; m++) {
    periods.push({ year: 2025, month: m, status: "PENDING" });
  }
  // 2025 Q3 → DRAFT (taslak)
  for (let m = 7; m <= 9; m++) {
    periods.push({ year: 2025, month: m, status: "DRAFT" });
  }

  return periods;
}

async function generateRecord(
  facilityId: string,
  config: FacilityConfig,
  year: number,
  month: number,
  status: string
) {
  // Yaz aylarında elektrik tüketimi artar (klima/soğutma) — mevsimsel etki
  const isSummer = month >= 6 && month <= 8;
  const isWinter = month <= 2 || month === 12;

  const entries = config.templates.map((t) => {
    let qty = randBetween(t.qtyMin, t.qtyMax);
    // Mevsimsel ayar
    if (t.category === "ELECTRICITY" && isSummer) qty *= 1.08;
    if (t.category === "NATURAL_GAS" && isWinter) qty *= 1.12;
    qty = round2(qty);

    const calc = computeEmission(t.scope, qty, t.emissionFactor);
    return {
      category: t.category,
      scope: t.scope,
      quantity: qty,
      unit: t.unit,
      emissionFactor: t.emissionFactor,
      calculatedEmission: round2(calc),
      notes: null,
    };
  });

  const scope1Total = round2(
    entries.filter((e) => e.scope === "SCOPE_1").reduce((s, e) => s + e.calculatedEmission, 0)
  );
  const scope2Total = round2(
    entries.filter((e) => e.scope === "SCOPE_2").reduce((s, e) => s + e.calculatedEmission, 0)
  );
  const embeddedTotal = round2(
    entries
      .filter((e) => e.scope === "SCOPE_3_EMBEDDED")
      .reduce((s, e) => s + e.calculatedEmission, 0)
  );

  const productionTons = randBetween(config.productionMin, config.productionMax);

  return prisma.emissionRecord.create({
    data: {
      facilityId,
      year,
      month,
      scope1Total,
      scope2Total,
      embeddedTotal,
      productionTons,
      productCnCode: config.cnCode,
      status,
      entries: { create: entries },
    },
  });
}

async function main() {
  const args = process.argv.slice(2);
  const reset = args.includes("--reset");

  const admin = await prisma.user.findUnique({
    where: { email: "buraksaritas1436@gmail.com" },
  });
  if (!admin?.companyId) {
    console.error("HATA: Admin kullanıcı veya şirket bulunamadı.");
    process.exit(1);
  }
  const companyId = admin.companyId;
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  console.log(`✓ Şirket: ${company?.name}`);

  // Reset: önce tüm verileri temizle
  if (reset) {
    console.log("⚠️  --reset: mevcut emisyon kayıtları + raporlar siliniyor...");
    await prisma.emissionRecord.deleteMany({
      where: { facility: { companyId } },
    });
    await prisma.cbamReport.deleteMany({ where: { companyId } });
    await prisma.importJob.deleteMany({ where: { companyId } });
    console.log("✓ Eski veriler temizlendi.");
  }

  // Idempotency kontrolü
  const existingRecords = await prisma.emissionRecord.count({
    where: { facility: { companyId } },
  });
  if (existingRecords > 0 && !reset) {
    console.log(
      `⚠️  ${existingRecords} mevcut emisyon kaydı var — yeniden oluşturmamak için çıkılıyor.`
    );
    console.log("    Reset için: npx ts-node ... populate-demo-data.ts --reset");
    return;
  }

  const facilities = await prisma.facility.findMany({ where: { companyId } });
  if (facilities.length === 0) {
    console.error(
      "HATA: Tesis yok. Önce: npx ts-node scripts/seed-demo.ts"
    );
    process.exit(1);
  }
  console.log(`✓ ${facilities.length} tesis bulundu.`);

  const periods = buildPeriods();
  console.log(
    `\n📊 ${periods.length} dönem × ${facilities.length} tesis = ${periods.length * facilities.length} kayıt üretilecek...`
  );

  // Emisyon kayıtları
  let created = 0;
  for (const facility of facilities) {
    const config = FACILITY_CONFIGS[facility.name];
    if (!config) {
      console.warn(`⚠️  Tesis için template yok: ${facility.name} — atlanıyor`);
      continue;
    }
    for (const p of periods) {
      await generateRecord(facility.id, config, p.year, p.month, p.status);
      created++;
    }
    console.log(`  ✓ ${facility.name}: ${periods.length} kayıt`);
  }
  console.log(`\n✅ Toplam ${created} emisyon kaydı oluşturuldu.`);

  // ----------------- CBAM Raporları -----------------
  console.log("\n📄 CBAM raporları oluşturuluyor...");
  const EU_ETS_PRICE = 85;

  // Yardımcı: belirli dönem için toplam emisyon hesapla
  async function periodTotal(year: number, startMonth: number, endMonth: number) {
    const records = await prisma.emissionRecord.findMany({
      where: {
        facility: { companyId },
        year,
        month: { gte: startMonth, lte: endMonth },
      },
      select: { scope1Total: true, scope2Total: true, embeddedTotal: true },
    });
    const total = records.reduce(
      (s, r) => s + r.scope1Total + r.scope2Total + (r.embeddedTotal ?? 0),
      0
    );
    return round2(total);
  }

  // 2024 Q4 raporu — SUBMITTED
  {
    const total = await periodTotal(2024, 10, 12);
    await prisma.cbamReport.create({
      data: {
        companyId,
        year: 2024,
        quarter: 4,
        reportType: "QUARTERLY",
        totalEmbeddedEmissions: total,
        estimatedCbamCost: round2(total * EU_ETS_PRICE),
        euEtsPrice: EU_ETS_PRICE,
        status: "SUBMITTED",
        createdAt: new Date("2025-01-15T10:00:00Z"),
      },
    });
    console.log(`  ✓ 2024 Q4 raporu: ${total} tCO₂e (SUBMITTED)`);
  }

  // 2025 Q1 raporu — SUBMITTED
  {
    const total = await periodTotal(2025, 1, 3);
    await prisma.cbamReport.create({
      data: {
        companyId,
        year: 2025,
        quarter: 1,
        reportType: "QUARTERLY",
        totalEmbeddedEmissions: total,
        estimatedCbamCost: round2(total * EU_ETS_PRICE),
        euEtsPrice: EU_ETS_PRICE,
        status: "SUBMITTED",
        createdAt: new Date("2025-04-20T09:30:00Z"),
      },
    });
    console.log(`  ✓ 2025 Q1 raporu: ${total} tCO₂e (SUBMITTED)`);
  }

  // 2025 Q2 raporu — DRAFT (henüz finalize edilmemiş)
  {
    const total = await periodTotal(2025, 4, 6);
    await prisma.cbamReport.create({
      data: {
        companyId,
        year: 2025,
        quarter: 2,
        reportType: "QUARTERLY",
        totalEmbeddedEmissions: total,
        estimatedCbamCost: round2(total * EU_ETS_PRICE),
        euEtsPrice: EU_ETS_PRICE,
        status: "DRAFT",
        createdAt: new Date("2025-07-08T14:15:00Z"),
      },
    });
    console.log(`  ✓ 2025 Q2 raporu: ${total} tCO₂e (DRAFT)`);
  }

  // ----------------- ImportJob log -----------------
  console.log("\n📥 ImportJob log oluşturuluyor...");
  await prisma.importJob.create({
    data: {
      companyId,
      source: "MANUAL_UPLOAD",
      fileName: "2024-tum-yil-emisyon-verileri.xlsx",
      totalRows: 120,
      importedRows: 120,
      failedRows: 0,
      status: "COMPLETED",
      createdBy: admin.id,
      createdAt: new Date("2025-01-12T11:20:00Z"),
    },
  });
  console.log("  ✓ MANUAL_UPLOAD: 120/120 satır başarıyla içe aktarıldı");

  // ----------------- Özet -----------------
  console.log("\n=== ÖZET ===");
  const recordCount = await prisma.emissionRecord.count({
    where: { facility: { companyId } },
  });
  const reportCount = await prisma.cbamReport.count({ where: { companyId } });
  const grandTotal = await periodTotal(2024, 1, 12);
  const grandTotal2025 = await periodTotal(2025, 1, 9);

  console.log(`📊 Emisyon kayıtları: ${recordCount}`);
  console.log(`📄 CBAM raporları   : ${reportCount}`);
  console.log(`🌍 2024 toplam emisyon: ${grandTotal} tCO₂e`);
  console.log(`🌍 2025 (9 ay) toplam : ${grandTotal2025} tCO₂e`);
  console.log(`💰 Tahmini 2024 CBAM maliyeti: ${round2(grandTotal * EU_ETS_PRICE)} EUR`);

  console.log("\n✅ Hesap demo verisi ile dolduruldu — şimdi dashboard'a göz at!");
}

main()
  .catch((e) => {
    console.error("HATA:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
