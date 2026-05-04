/**
 * CarbonIZ — Emisyon toplamı için TEK hesap noktası.
 *
 * Dashboard, AI Analiz, Simulator, CBAM PDF, XML ve tahmini maliyet kartları
 * HEPSİ bu modülü kullanır. Böylece "1.716,59 tCO2e" gibi bir değer farklı
 * ekranlarda farklı çıkmaz; Scope 3 Gömülü hiçbir ekranda sessizce düşmez.
 *
 * İki farklı görüş açısı üretiyoruz:
 *
 *  1) computeFootprintTotals(records)
 *     — Kayıt seviyesinde CN kodu ya da üretim olmasa bile HER emisyon kaydı
 *       toplama katkı sağlar. Kullanım: dashboard "Toplam Emisyon", AI
 *       Analiz, Simulator ve CBAM PDF özet kartı / CBAM kayıtlar tablosu.
 *
 *  2) computeGoodTotals(cleanRecords)
 *     — Sadece isValidCbamGood() filtresini geçmiş kayıtlar (CN + üretim).
 *       Kullanım: CBAM XML <CbamGood> ürün bloğu ve "SpecificEmbedded" başına
 *       düşen yoğunluk hesabı.
 *
 *  Bu ayrım, KAYNAĞI aynı (prisma emissionRecord) olan iki farklı agregasyonu
 *  netleştirir: BİR: karbon ayak izi toplamı (her şey dahil), İKİ: CBAM
 *  portalına gönderilecek "ürün" bazlı beyan seti.
 */

export interface RecordLike {
  scope1Total: number;
  scope2Total: number;
  embeddedTotal?: number | null;
  productionTons?: number | null;
  productCnCode?: string | null;
}

export interface EmissionFootprint {
  scope1: number;
  scope2: number;
  scope3: number; // embedded / upstream
  total: number;
  productionTons: number;
  /** tCO2e / t, üretim yoksa 0 */
  intensity: number;
  /** recordCount: toplam kayıt; cbamEligibleCount: CN+üretimli kayıt */
  recordCount: number;
  cbamEligibleCount: number;
  /** Toplamın CBAM'e uygun ürünlere atfedilemeyen kısmı (bilgi amaçlı) */
  unattributedScope3: number;
}

/**
 * Kayıt seviyesinde geçerli bir CBAM ürünü mü? Canonical implementasyon
 * `lib/cbam/is-valid-good.ts`'tedir. Burada yalnızca isim alias'ı tutuluyor
 * (bu modülün interna sözleşmesini bozmamak için).
 */
import { isValidCbamGood } from "@/lib/cbam/is-valid-good";
export const isValidCbamRecord = isValidCbamGood;

/**
 * Ayak izi (footprint) toplamı — HER emisyon kaydı toplama katkı sağlar.
 *
 * CBAM PDF özet kartı, dashboard toplam kartı, AI analiz dataContext, ve
 * CBAM report.totalEmbeddedEmissions HEPSİ bu fonksiyonu kullanır.
 */
export function computeFootprintTotals(records: RecordLike[]): EmissionFootprint {
  let scope1 = 0;
  let scope2 = 0;
  let scope3 = 0;
  let production = 0;
  let scope3Eligible = 0;
  let cbamEligibleCount = 0;

  for (const r of records) {
    const s1 = r.scope1Total ?? 0;
    const s2 = r.scope2Total ?? 0;
    const s3 = r.embeddedTotal ?? 0;
    const p = r.productionTons ?? 0;
    scope1 += s1;
    scope2 += s2;
    scope3 += s3;
    production += p;
    if (isValidCbamRecord(r)) {
      cbamEligibleCount += 1;
      scope3Eligible += s3;
    }
  }

  const total = scope1 + scope2 + scope3;
  const intensity = production > 0 ? total / production : 0;
  const unattributedScope3 = Math.max(scope3 - scope3Eligible, 0);

  return {
    scope1,
    scope2,
    scope3,
    total,
    productionTons: production,
    intensity,
    recordCount: records.length,
    cbamEligibleCount,
    unattributedScope3,
  };
}

/**
 * CBAM Estimated Cost — footprint.total × EU ETS referans fiyatı.
 * (Formül tek noktada. Bütün ekranlar aynı sayıyı üretir.)
 */
export function computeEstimatedCbamCost(
  footprint: EmissionFootprint,
  euEtsPrice: number
): number {
  return footprint.total * euEtsPrice;
}

/**
 * Dashboard / AI / Simulator için kısa özet — sayıları sabitlemeden önce
 * 2 ondalık basamağa yuvarlar. UI'da formatNumber() tr-TR lokaline dönüştürür.
 */
export function roundFootprint(f: EmissionFootprint) {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const r4 = (n: number) => Math.round(n * 10000) / 10000;
  return {
    scope1: r2(f.scope1),
    scope2: r2(f.scope2),
    scope3: r2(f.scope3),
    total: r2(f.total),
    productionTons: r2(f.productionTons),
    intensity: r4(f.intensity),
    recordCount: f.recordCount,
    cbamEligibleCount: f.cbamEligibleCount,
    unattributedScope3: r2(f.unattributedScope3),
  };
}
