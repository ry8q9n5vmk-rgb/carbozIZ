// Her mutation sonrasında revalidatePath("/dashboard", "layout") çağrılır;
// force-dynamic ile birlikte, en son DB durumu her sayfa açılışında okunur.
export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import StatsCards from "@/components/dashboard/StatsCards";
import EmissionChart from "@/components/dashboard/EmissionChart";
import ScopeDistribution from "@/components/dashboard/ScopeDistribution";
import RecentActivity from "@/components/dashboard/RecentActivity";
import Link from "next/link";
import { Plus, FileText } from "lucide-react";
import { DEFAULT_ETS_PRICE } from "@/lib/constants";
import { formatEmissionSource } from "@/lib/emission-source";
import {
  computeFootprintTotals,
  computeEstimatedCbamCost,
} from "@/lib/emission-totals";
import { aggregateByMonth } from "@/lib/aggregations/monthly";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.companyId) {
    redirect("/login");
  }

  const companyId = session.user.companyId;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { facilities: true },
  });

  if (!company) {
    redirect("/login");
  }

  const facilityIds = company.facilities.map((f) => f.id);

  // En son veri olan yılı bul
  const latestRecord = await prisma.emissionRecord.findFirst({
    where: { facilityId: { in: facilityIds } },
    orderBy: { year: "desc" },
    select: { year: true },
  });

  const currentYear = latestRecord?.year ?? new Date().getFullYear();
  const previousYear = currentYear - 1;

  const [currentYearRecords, previousYearRecords] = await Promise.all([
    prisma.emissionRecord.findMany({
      where: { facilityId: { in: facilityIds }, year: currentYear },
      include: { facility: true },
      orderBy: [{ month: "asc" }],
    }),
    prisma.emissionRecord.findMany({
      where: { facilityId: { in: facilityIds }, year: previousYear },
    }),
  ]);

  // Tek gerçek kaynak (src/lib/emission-totals.ts) — PDF, XML, AI ve
  // dashboard aynı hesap mekanizmasını kullanır; sayı farkı oluşamaz.
  const fpCurrent = computeFootprintTotals(currentYearRecords);
  const fpPrevious = computeFootprintTotals(previousYearRecords);

  const scope1Total = fpCurrent.scope1;
  const scope2Total = fpCurrent.scope2;
  const embeddedTotal = fpCurrent.scope3;
  const totalEmissions = fpCurrent.total;
  const totalProduction = fpCurrent.productionTons;
  const emissionIntensity = fpCurrent.intensity;

  const prevTotal = fpPrevious.total;
  const prevIntensity = fpPrevious.intensity;

  const previousYearChange = prevTotal > 0 ? ((totalEmissions - prevTotal) / prevTotal) * 100 : 0;
  const intensityChange = prevIntensity > 0 ? ((emissionIntensity - prevIntensity) / prevIntensity) * 100 : 0;

  const cbamCost = computeEstimatedCbamCost(fpCurrent, DEFAULT_ETS_PRICE);

  // EmissionChart 12 aylık tam dolu veri bekler (boş aylar 0). Tek-kaynak
  // aggregator burayı da besler — analysis ve PDF route ile aynı sayı.
  const monthlyData = aggregateByMonth(currentYearRecords).map((m) => ({
    month: m.month,
    scope1: m.scope1,
    scope2: m.scope2,
    scope3: m.embedded,
  }));

  const recentRecords = await prisma.emissionRecord.findMany({
    where: { facilityId: { in: facilityIds } },
    include: {
      facility: true,
      entries: {
        select: { scope: true, category: true, calculatedEmission: true },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 8,
  });

  const recentActivity = recentRecords.map((r) => {
    // Birincil kaynak: en yüksek hesaplanmış emisyona sahip entry;
    // eğer embedded (Kapsam 3) tüm entry toplamından büyükse → Kapsam 3 / Hammadde.
    const entries = r.entries ?? [];
    const topEntry = entries.reduce<(typeof entries)[number] | null>(
      (top, e) =>
        top == null || e.calculatedEmission > top.calculatedEmission ? e : top,
      null
    );
    const entriesSum = entries.reduce(
      (s, e) => s + (e.calculatedEmission ?? 0),
      0
    );
    const embedded = r.embeddedTotal ?? 0;

    let rawScope = "";
    let rawCategory = "";
    if (embedded > entriesSum && embedded > 0) {
      rawScope = "SCOPE_3_EMBEDDED";
      rawCategory = "EMBEDDED";
    } else if (topEntry) {
      rawScope = topEntry.scope;
      rawCategory = topEntry.category;
    } else if (embedded > 0) {
      rawScope = "SCOPE_3_EMBEDDED";
      rawCategory = "EMBEDDED";
    }

    const src = formatEmissionSource(rawScope, rawCategory);

    return {
      id: r.id,
      facilityName: r.facility.name,
      year: r.year,
      month: r.month,
      totalEmission: r.scope1Total + r.scope2Total + embedded,
      status: r.status,
      updatedAt: r.updatedAt.toISOString(),
      primaryScope: src.scope, // "Kapsam 1|2|3" | "—"
      primaryCategory: src.category, // Türkçe kategori
      primarySourceLabel: src.label, // birleşik label "Kapsam 2 - Elektrik"
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Kontrol Paneli</h1>
          <p className="text-sm text-muted-foreground sm:text-base">{company.name} &mdash; {currentYear} emisyon özeti</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Link href="/dashboard/emissions" className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
            <Plus className="h-4 w-4" /> Yeni Kayıt
          </Link>
          <Link href="/dashboard/cbam" className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg border border-gray-600 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-white/5 transition-colors">
            <FileText className="h-4 w-4" /> CBAM Raporu
          </Link>
        </div>
      </div>

      <StatsCards
        totalEmissions={totalEmissions}
        previousYearChange={previousYearChange}
        cbamCost={cbamCost}
        scope1Total={scope1Total}
        scope2Total={scope2Total}
        embeddedTotal={embeddedTotal}
        emissionIntensity={emissionIntensity}
        intensityChange={intensityChange}
        totalProduction={totalProduction}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EmissionChart data={monthlyData} />
        </div>
        <div>
          <ScopeDistribution
            scope1Total={scope1Total}
            scope2Total={scope2Total}
            scope3Total={embeddedTotal}
          />
        </div>
      </div>

      <RecentActivity records={recentActivity} />
    </div>
  );
}
