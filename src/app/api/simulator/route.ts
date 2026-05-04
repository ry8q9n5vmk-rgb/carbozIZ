import { prisma } from "@/lib/prisma";
import { getPlan } from "@/lib/plan";
import { computeFootprintTotals } from "@/lib/emission-totals";
import { requireAuth } from "@/lib/api-guard";
import { ok, fail } from "@/lib/api-response";
import { round2 } from "@/lib/utils";

export async function GET() {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const company = await prisma.company.findUnique({
    where: { id: g.companyId },
    select: { plan: true },
  });
  if (!getPlan(company?.plan).features.simulator) {
    return fail("Bu özellik planınızda yok", 403, { code: "PLAN_REQUIRED" });
  }

  // En son veri olan yılı bul
  const facilities = await prisma.facility.findMany({
    where: { companyId: g.companyId },
    select: { id: true },
  });
  const facilityIds = facilities.map((f) => f.id);

  const latestRecord = await prisma.emissionRecord.findFirst({
    where: { facilityId: { in: facilityIds } },
    orderBy: { year: "desc" },
    select: { year: true },
  });

  const year = latestRecord?.year ?? new Date().getFullYear();

  const records = await prisma.emissionRecord.findMany({
    where: {
      facilityId: { in: facilityIds },
      year,
    },
  });

  // Tek gerçek kaynak: dashboard / AI / PDF / XML / CBAM ile birebir aynı
  // toplamı üretir (src/lib/emission-totals.ts). Simülatör başlangıç değeri
  // bu yüzden dashboard'daki "Toplam Emisyon" kartıyla eşleşir.
  const fp = computeFootprintTotals(records);

  return ok({
    totalEmissions: round2(fp.total),
    scope1: round2(fp.scope1),
    scope2: round2(fp.scope2),
    scope3: round2(fp.scope3),
    year,
  });
}
