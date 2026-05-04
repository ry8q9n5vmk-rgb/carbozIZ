import { prisma } from "@/lib/prisma";
import { EMISSION_FACTORS, DEFAULT_ETS_PRICE } from "@/lib/constants";
import { MONTH_LABELS } from "@/lib/labels/months";
import { computeFootprintTotals } from "@/lib/emission-totals";
import { aggregateByFacility } from "@/lib/aggregations/by-facility";
import { aggregateByMonth } from "@/lib/aggregations/monthly";

/**
 * AI Analiz veri-bağlamı servisi.
 *
 * Önceden `app/api/analysis/route.ts` içinde 200+ satırlık mega-handler vardı:
 * auth + plan + apiKey + DB sorguları + reduce loop'lar + dataContext template
 * + Anthropic çağrısı, hepsi bir arada.
 *
 * Bu servis "veri tarafını" alır:
 *   1. Şirketin son veri yılını bul
 *   2. O yıl + önceki yıl emisyon kayıtlarını çek
 *   3. Footprint (tek-kaynak), tesis/aylık dağılımları (tek-kaynak aggregator),
 *      yakıt-hammadde dağılımı, peak ay
 *   4. Anthropic prompt'una embed edilecek `dataContext` string'ini hazırla
 *   5. Frontend'in göstereceği `summary` payload'unu üret
 *
 * Route handler bu yapıyı alır + `buildAnalysisPrompt()` ile birleştirip
 * Anthropic'e gönderir. Hesap mantığı route'tan çıktığı için aynı dataset'i
 * test/script ile de tüketebiliriz.
 *
 * `null` döner: şirket bulunamadı (route 404 verir).
 */

export interface AnalysisSummary {
  totalEmissions: string;
  scope1Total: string;
  scope2Total: string;
  scope3Total: string;
  yoyChange: string;
  facilityCount: number;
  estimatedCbamCost: string;
  peakMonth: string;
  year: number;
}

export interface AnalysisDataContext {
  companyName: string;
  sector: string;
  facilityCount: number;
  year: number;

  totalEmissions: number;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal: number;

  scope1Pct: string;
  scope2Pct: string;
  scope3Pct: string;
  yoyChange: string;

  /** Pik ay info — prompt'ta gerekli. */
  peakMonthLabel: string;
  peakMonthScopes: { scope1: string; scope2: string; scope3: string; total: string };

  euEtsPrice: number;
  estimatedCbamCost: number;

  /** Anthropic prompt'una embed edilecek hazır string. */
  dataContext: string;

  /** Frontend'e gönderilecek özet. */
  summary: AnalysisSummary;
}

export async function buildAnalysisContext(
  companyId: string,
  options: { euEtsPrice?: number } = {}
): Promise<AnalysisDataContext | null> {
  const euEtsPrice = options.euEtsPrice ?? DEFAULT_ETS_PRICE;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { facilities: true },
  });
  if (!company) return null;

  const facilityIds = company.facilities.map((f) => f.id);

  // En son veri olan yılı bul (kullanıcı 2024 verilerini analiz etmek istiyorsa
  // ama 2026 boş ise, dolu en güncel yılı seçer).
  const latestRecord = await prisma.emissionRecord.findFirst({
    where: { facilityId: { in: facilityIds } },
    orderBy: { year: "desc" },
    select: { year: true },
  });
  const currentYear = latestRecord?.year ?? new Date().getFullYear();
  const previousYear = currentYear - 1;

  const [currentRecords, previousRecords, entries, cbamReports] = await Promise.all([
    prisma.emissionRecord.findMany({
      where: { facilityId: { in: facilityIds }, year: currentYear },
      include: { facility: true },
      orderBy: [{ month: "asc" }],
    }),
    prisma.emissionRecord.findMany({
      where: { facilityId: { in: facilityIds }, year: previousYear },
    }),
    prisma.emissionEntry.findMany({
      where: {
        emissionRecord: { facilityId: { in: facilityIds }, year: currentYear },
      },
      include: { emissionRecord: { include: { facility: true } } },
    }),
    prisma.cbamReport.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
  ]);

  // Tek-kaynak footprint hesabı.
  const fp = computeFootprintTotals(currentRecords);
  const prevFp = computeFootprintTotals(previousRecords);
  const totalEmissions = fp.total;
  const scope1Total = fp.scope1;
  const scope2Total = fp.scope2;
  const embeddedTotal = fp.scope3;

  const yoyChange =
    prevFp.total > 0
      ? (((totalEmissions - prevFp.total) / prevFp.total) * 100).toFixed(1)
      : "N/A";

  const scope1Pct = totalEmissions > 0 ? ((scope1Total / totalEmissions) * 100).toFixed(1) : "0.0";
  const scope2Pct = totalEmissions > 0 ? ((scope2Total / totalEmissions) * 100).toFixed(1) : "0.0";
  const scope3Pct = totalEmissions > 0 ? ((embeddedTotal / totalEmissions) * 100).toFixed(1) : "0.0";

  // Tesis dağılımı (tek-kaynak aggregator).
  const facilityBreakdown = aggregateByFacility(currentRecords).map((f) => ({
    name: f.name,
    city: f.city,
    scope1: f.scope1.toFixed(2),
    scope2: f.scope2.toFixed(2),
    scope3: f.embedded.toFixed(2),
    total: f.total.toFixed(2),
  }));

  // Aylık trend — boş aylar üretilir, sonra total>0 olanlar filtrelenir.
  const monthlyTrend = aggregateByMonth(currentRecords)
    .map((m) => ({
      month: MONTH_LABELS[m.month - 1],
      scope1: m.scope1.toFixed(2),
      scope2: m.scope2.toFixed(2),
      scope3: m.embedded.toFixed(2),
      total: m.total.toFixed(2),
    }))
    .filter((m) => parseFloat(m.total) > 0);

  // Yakıt / hammadde dağılımı — entry seviyesinde category bazlı.
  // Ayrıca record.embeddedTotal ile entries toplamı arasındaki residual
  // (entry'siz embedded girişleri) ayrı bir bucket'a düşer.
  const fuelBreakdown: Record<string, number> = {};
  let entriesEmbeddedSum = 0;
  for (const e of entries) {
    const label = EMISSION_FACTORS[e.category]?.label ?? e.category;
    fuelBreakdown[label] = (fuelBreakdown[label] || 0) + e.calculatedEmission;
    if (e.scope === "SCOPE_3_EMBEDDED") {
      entriesEmbeddedSum += e.calculatedEmission;
    }
  }
  const embeddedResidual = embeddedTotal - entriesEmbeddedSum;
  if (embeddedResidual > 0.01) {
    fuelBreakdown["Gömülü / Hammadde (kayıt seviyesi)"] =
      (fuelBreakdown["Gömülü / Hammadde (kayıt seviyesi)"] || 0) + embeddedResidual;
  }

  // En yüksek emisyon ayı — Kapsam 3 dahil toplam üzerinden.
  const peakMonth = monthlyTrend.reduce(
    (max, m) => (parseFloat(m.total) > parseFloat(max.total) ? m : max),
    monthlyTrend[0] ?? { month: "-", total: "0", scope1: "0", scope2: "0", scope3: "0" }
  );

  const estimatedCbamCost = totalEmissions * euEtsPrice;

  const dataContext = `
FIRMA: ${company.name}
SEKTÖR: ${company.sector}
TESİS SAYISI: ${company.facilities.length}
VERİ YILI: ${currentYear}

TOPLAM EMİSYON: ${totalEmissions.toFixed(2)} ton CO₂e
(Bu değer Kapsam 1 + Kapsam 2 + Kapsam 3 Gömülü toplamıdır — dashboardda
gösterilen "Toplam Emisyon" ile birebir aynıdır.)
- Kapsam 1 (Doğrudan yanma): ${scope1Total.toFixed(2)} ton CO₂e (%${scope1Pct})
- Kapsam 2 (Dolaylı enerji / elektrik): ${scope2Total.toFixed(2)} ton CO₂e (%${scope2Pct})
- Kapsam 3 Gömülü (Hammadde / tedarik zinciri): ${embeddedTotal.toFixed(2)} ton CO₂e (%${scope3Pct})
- Önceki Yıl Değişim: %${yoyChange}

ÖNEMLİ — KAPSAM 3 GÖMÜLÜ EMİSYON NOTU:
Kapsam 3 gömülü emisyon, tesisin satın aldığı hammaddelerin (örn. çelik kütük,
demir cevheri, alüminyum) üretiminde tedarikçi tarafından salınan CO₂'dir.
CBAM (Sınırda Karbon Düzenleme Mekanizması) bu "embedded emissions" değerini
Kapsam 1/2 ile aynı önemde raporlanmasını zorunlu tutar. Tedarikçi EF
(emisyon faktörü) verisi veya AB default değerleri ile hesaplanır ve tamamen
geçerli, denetlenebilir veridir. Bu değeri "tutarsız", "aykırı", "outlier"
ya da "veri hatası" olarak yorumlama — yüksek olması hammadde yoğun üretimin
doğal sonucudur ve CBAM kapsamındaki temel maliyet kalemidir.

TESİS BAZLI DAĞILIM:
${facilityBreakdown.map((f) => `- ${f.name} (${f.city}): Kapsam1=${f.scope1}, Kapsam2=${f.scope2}, Kapsam3=${f.scope3}, Toplam=${f.total} ton CO₂e`).join("\n")}

AYLIK TREND (Kapsam 1+2+3 toplamı):
${monthlyTrend.map((m) => `- ${m.month}: Toplam=${m.total} (K1=${m.scope1}, K2=${m.scope2}, K3=${m.scope3}) ton CO₂e`).join("\n")}

YAKIT / HAMMADDE DAĞILIMI:
${Object.entries(fuelBreakdown).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${v.toFixed(2)} ton CO₂e`).join("\n")}

EN YÜKSEK EMİSYON AYI: ${peakMonth.month} (${peakMonth.total} ton CO₂e —
K1=${peakMonth.scope1}, K2=${peakMonth.scope2}, K3=${peakMonth.scope3}).
Not: Bu aydaki artışın kaynağını dağılıma bakarak (K3 baskınsa hammadde
alımı, K1 baskınsa yakıt tüketimi) açıklayın; "anomali" olarak etiketlemeyin.

CBAM RAPORLARI: ${cbamReports.length} adet
${cbamReports.map((r) => `- ${r.year} Q${r.quarter}: ${r.totalEmbeddedEmissions.toFixed(2)} ton, ${r.estimatedCbamCost.toFixed(2)} EUR`).join("\n")}

TAHMİNİ CBAM MALİYETİ (${euEtsPrice} EUR/ton): ${estimatedCbamCost.toFixed(2)} EUR
`;

  const summary: AnalysisSummary = {
    totalEmissions: totalEmissions.toFixed(2),
    scope1Total: scope1Total.toFixed(2),
    scope2Total: scope2Total.toFixed(2),
    scope3Total: embeddedTotal.toFixed(2),
    yoyChange,
    facilityCount: company.facilities.length,
    estimatedCbamCost: estimatedCbamCost.toFixed(2),
    peakMonth: peakMonth.month,
    year: currentYear,
  };

  return {
    companyName: company.name,
    sector: company.sector,
    facilityCount: company.facilities.length,
    year: currentYear,
    totalEmissions,
    scope1Total,
    scope2Total,
    embeddedTotal,
    scope1Pct,
    scope2Pct,
    scope3Pct,
    yoyChange,
    peakMonthLabel: peakMonth.month,
    peakMonthScopes: {
      scope1: peakMonth.scope1,
      scope2: peakMonth.scope2,
      scope3: peakMonth.scope3,
      total: peakMonth.total,
    },
    euEtsPrice,
    estimatedCbamCost,
    dataContext,
    summary,
  };
}
