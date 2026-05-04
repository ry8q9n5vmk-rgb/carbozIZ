/**
 * CarbonIZ — Stratejik İçgörü Özet Motoru.
 *
 * PDF raporunun "Stratejik İçgörüler" bölümü ve AI panelinin özet alanları
 * için kullanılır. Deterministik kurallarla üretilen içgörüler; yalnız
 * firma verilerine bakar, harici LLM çağrısı YAPMAZ (PDF üretimi sırasında
 * timeout ve maliyet riskini ortadan kaldırır).
 *
 * Tüm sayısal değerler `computeFootprintTotals()` sonucundan türetilir; PDF
 * özet kartı ile içgörülerin birbirinden sapmaması garanti edilir.
 */

import type { EmissionFootprint } from "./emission-totals";
import { MONTH_LABELS_ASCII } from "@/lib/labels/months";

export interface InsightRecord {
  facilityId?: string;
  facility?: { name: string; city?: string | null } | null;
  month: number;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal?: number | null;
  productionTons?: number | null;
}

export interface StrategicInsight {
  title: string;
  detail: string;
  tag: "POSITIVE" | "WARNING" | "INFO" | "RISK";
}

function num(n: number, d = 2): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(n);
}

/**
 * Ana üretici — footprint + rapor dönemi kayıtlarından 4-6 içgörü çıkarır.
 * Çıktı: PDF "Stratejik İçgörüler" bölümüne sıralı olarak basılır.
 */
export function generateStrategicInsights(
  footprint: EmissionFootprint,
  records: InsightRecord[],
  options: {
    euEtsPrice: number;
    previousTotal?: number | null;
  }
): StrategicInsight[] {
  const insights: StrategicInsight[] = [];
  const total = footprint.total;

  if (total <= 0) {
    insights.push({
      title: "Emisyon verisi bulunamadi",
      detail:
        "Bu donemde raporlanmis emisyon kaydi yok. Tesislerinizin aylik kayitlarini girerek baslayin.",
      tag: "INFO",
    });
    return insights;
  }

  // 1) Kapsam dagilimi — baskin kapsama gore yonlendirme
  const s1p = (footprint.scope1 / total) * 100;
  const s2p = (footprint.scope2 / total) * 100;
  const s3p = (footprint.scope3 / total) * 100;
  const dominantScope = [
    { name: "Kapsam 1 (dogrudan yakit)", value: footprint.scope1, pct: s1p },
    { name: "Kapsam 2 (dolayli enerji)", value: footprint.scope2, pct: s2p },
    { name: "Kapsam 3 Gomulu (hammadde)", value: footprint.scope3, pct: s3p },
  ].sort((a, b) => b.value - a.value)[0];

  if (dominantScope.pct >= 60) {
    insights.push({
      title: `${dominantScope.name} emisyonlarin %${num(dominantScope.pct, 0)}'ini olusturuyor`,
      detail:
        dominantScope.name.startsWith("Kapsam 3")
          ? `Hammadde kaynakli gomulu emisyon ${num(dominantScope.value)} tCO2e ile en buyuk kalem. CBAM vergilendirmesinde dogrudan maliyete donuser — dusuk karbonlu tedarikciye gecis veya hurda girdi oraninin artirilmasi en yuksek azaltim potansiyelini sunar.`
          : dominantScope.name.startsWith("Kapsam 2")
            ? `Satin alinan elektrik/buhar kaynakli dolayli emisyon agir basiyor. YEK-G sertifikali yesil elektrik anlasmasi ile bu kalemi ciddi oranda dusurebilirsiniz.`
            : `Yakıt tuketimi kaynakli dogrudan emisyon agir basiyor. Kazan/brulor verimliligi ve dusuk-karbonlu yakit gecisi (dogalgaz veya biyogaz) oncelikli aksiyon olmali.`,
      tag: "WARNING",
    });
  }

  // 2) Kapsam 3 onemli ama sessiz kalmasin
  if (footprint.scope3 > 0 && dominantScope.pct < 60) {
    insights.push({
      title: `Kapsam 3 gomulu emisyon ${num(footprint.scope3)} tCO2e (%${num(s3p, 1)})`,
      detail:
        "Bu deger tedarikcilerinizin urettigi hammaddelerden gelir ve CBAM beyannamesinin temel kalemidir. Tutarsizlik degil — regulasyon geregi ayrica raporlanmasi gereken gecerli bir veridir.",
      tag: "INFO",
    });
  }

  // 3) Yillik karsilastirma
  if (options.previousTotal != null && options.previousTotal > 0) {
    const delta = ((total - options.previousTotal) / options.previousTotal) * 100;
    if (Math.abs(delta) >= 5) {
      insights.push({
        title: delta > 0
          ? `Gecen yila gore %${num(delta, 1)} artis`
          : `Gecen yila gore %${num(Math.abs(delta), 1)} azalma`,
        detail: delta > 0
          ? `Emisyon ${num(options.previousTotal)} → ${num(total)} tCO2e seviyesine yukseldi. Artisi en iyi aciklayan kaynagi tespit etmek icin aylik ve tesis bazli dagilima bakin.`
          : `Emisyon ${num(options.previousTotal)} → ${num(total)} tCO2e seviyesine geriledi. Azaltim politikalariniz isliyor — surdurulebilirlik raporunda vurgulayin.`,
        tag: delta > 0 ? "RISK" : "POSITIVE",
      });
    }
  }

  // 4) Aylik pik tespit
  const monthlyTotals = new Map<number, number>();
  for (const r of records) {
    const t =
      r.scope1Total + r.scope2Total + (r.embeddedTotal ?? 0);
    monthlyTotals.set(r.month, (monthlyTotals.get(r.month) ?? 0) + t);
  }
  const peak = Array.from(monthlyTotals.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];
  if (peak && peak[1] > 0) {
    const peakMonth = MONTH_LABELS_ASCII[peak[0] - 1];
    // Bu ay icin K3 payi var mi?
    const peakRecords = records.filter((r) => r.month === peak[0]);
    const peakScope3 = peakRecords.reduce(
      (s, r) => s + (r.embeddedTotal ?? 0),
      0
    );
    const peakS3p = peak[1] > 0 ? (peakScope3 / peak[1]) * 100 : 0;
    insights.push({
      title: `Pik ay: ${peakMonth} — ${num(peak[1])} tCO2e`,
      detail:
        peakS3p > 50
          ? `Bu aydaki artisin %${num(peakS3p, 0)}'i hammadde alimi kaynakli (Kapsam 3 gomulu). Anomali degildir — uretim plani geregi buyuk hammadde girisi yapildigi donem.`
          : `Bu ayin emisyon yukunu dusurmek icin vardiya/kapasite planlamasini ve yakit tuketimini inceleyin.`,
      tag: "INFO",
    });
  }

  // 5) Tesis konsantrasyonu
  const facilityTotals = new Map<string, { name: string; total: number }>();
  for (const r of records) {
    const name = r.facility?.name ?? r.facilityId ?? "Bilinmeyen";
    const t =
      r.scope1Total + r.scope2Total + (r.embeddedTotal ?? 0);
    const key = name;
    const cur = facilityTotals.get(key) ?? { name, total: 0 };
    cur.total += t;
    facilityTotals.set(key, cur);
  }
  const topFacility = Array.from(facilityTotals.values()).sort(
    (a, b) => b.total - a.total
  )[0];
  if (topFacility && total > 0) {
    const pct = (topFacility.total / total) * 100;
    if (pct >= 50 && facilityTotals.size > 1) {
      insights.push({
        title: `"${topFacility.name}" tesisi emisyonlarin %${num(pct, 0)}'inden sorumlu`,
        detail: `Toplam ${num(topFacility.total)} tCO2e ile digerlerinden belirgin onde. Yatirim ve verimlilik projelerinde bu tesise oncelik verilmesi, firma geneline en hizli iyilesmeyi saglar.`,
        tag: "WARNING",
      });
    }
  }

  // 6) CBAM maliyet riski
  const cbamCost = total * options.euEtsPrice;
  if (cbamCost > 0) {
    const level =
      cbamCost >= 500000 ? "Yuksek" : cbamCost >= 100000 ? "Orta" : "Dusuk";
    insights.push({
      title: `Tahmini CBAM maliyeti: ${num(cbamCost)} EUR (${level} risk)`,
      detail: `AB ETS referans fiyati ${options.euEtsPrice} EUR/tCO2e uzerinden hesaplandi. Serbest tahsisatin sifirlandigi 2026+ kesin donemde bu tutarin tamami odenir; gomulu emisyonu azaltmak dogrudan bilançoya yansiyacaktir.`,
      tag: level === "Yuksek" ? "RISK" : level === "Orta" ? "WARNING" : "POSITIVE",
    });
  }

  return insights.slice(0, 6);
}
