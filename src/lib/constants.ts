/**
 * Sayısal/teknik sabitler ve hesap fonksiyonları.
 *
 * NOT (Faz 2-3 sonrası): Bu dosyadan çıkarılanlar:
 *   • MONTH_LABELS, SECTOR_LABELS  → src/lib/labels/
 *   • formatNumber, formatCurrency → src/lib/format/
 *
 * Burada sadece **veri** + **saf hesap fonksiyonları** kalır:
 *   • emisyon faktörleri (EMISSION_FACTORS, UNIT_LABELS, GROUP_LABELS)
 *   • CBAM hesap sabitleri (CORRECTION_FACTOR, DEFAULT_ETS_PRICE)
 *   • saf hesap fonksiyonları (calculateEmission, calculateCbamCost)
 */

export const EMISSION_FACTORS: Record<
  string,
  { factor: number; unit: string; scope: string; label: string; group?: string }
> = {
  // Scope 1 — doğrudan yakıt yakımı
  NATURAL_GAS: { factor: 2.02, unit: "M3", scope: "SCOPE_1", label: "Doğalgaz", group: "FUEL" },
  DIESEL: { factor: 2.68, unit: "LITER", scope: "SCOPE_1", label: "Dizel", group: "FUEL" },
  FUEL_OIL: { factor: 3.15, unit: "KG", scope: "SCOPE_1", label: "Fuel Oil", group: "FUEL" },
  LPG: { factor: 1.51, unit: "LITER", scope: "SCOPE_1", label: "LPG", group: "FUEL" },
  COAL: { factor: 2.42, unit: "KG", scope: "SCOPE_1", label: "Kömür", group: "FUEL" },

  // Scope 2 — dolaylı enerji
  ELECTRICITY: { factor: 0.44, unit: "KWH", scope: "SCOPE_2", label: "Elektrik", group: "ENERGY" },
  STEAM: { factor: 0.07, unit: "KWH", scope: "SCOPE_2", label: "Buhar", group: "ENERGY" },

  // Scope 3 — satın alınan hammaddelerden kaynaklı gömülü (embedded) emisyonlar.
  // Faktörler tedarikçi verisine göre (tCO2e/ton) girilir; defaultlar sektör ortalamasıdır.
  RAW_STEEL_BILLET: { factor: 2.1, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Çelik kütük/billet (satın alım)", group: "EMBEDDED" },
  RAW_SCRAP_STEEL: { factor: 0.4, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Hurda çelik", group: "EMBEDDED" },
  RAW_IRON_ORE: { factor: 0.2, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Demir cevheri", group: "EMBEDDED" },
  RAW_COKE: { factor: 3.2, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Kok kömürü", group: "EMBEDDED" },
  RAW_LIMESTONE: { factor: 0.44, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Kireç taşı", group: "EMBEDDED" },
  RAW_ALUMINA: { factor: 1.5, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Alümina (Al2O3)", group: "EMBEDDED" },
  RAW_BAUXITE: { factor: 0.5, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Boksit", group: "EMBEDDED" },
  RAW_ALUMINUM_INGOT: { factor: 16.5, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Alüminyum külçe", group: "EMBEDDED" },
  RAW_FERROALLOY: { factor: 3.8, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Ferro alyaj", group: "EMBEDDED" },
  RAW_OTHER: { factor: 0, unit: "TON", scope: "SCOPE_3_EMBEDDED", label: "Diğer hammadde (tedarikçi faktörü)", group: "EMBEDDED" },
};

export const UNIT_LABELS: Record<string, string> = {
  KWH: "kWh",
  M3: "m³",
  LITER: "Litre",
  KG: "kg",
  TON: "Ton",
};

export const CATEGORY_OPTIONS = Object.entries(EMISSION_FACTORS).map(([key, val]) => ({
  value: key,
  label: val.label,
  group: val.group ?? "FUEL",
  scope: val.scope,
}));

export const GROUP_LABELS: Record<string, string> = {
  FUEL: "Yakıt (Scope 1)",
  ENERGY: "Enerji (Scope 2)",
  EMBEDDED: "Gömülü Emisyon (Scope 3 — Hammadde)",
};

export const CORRECTION_FACTOR = 1.0;

/**
 * AB ETS referans fiyatı (EUR/ton CO2).
 * Simülatör, dashboard tahmini ve AI analiz prompt'u bu değeri varsayılan olarak kullanır.
 * Gerçek zamanlı fiyat için /api/simulator üzerinden kullanıcı override edebilir.
 */
export const DEFAULT_ETS_PRICE = 85;

/**
 * Scope-aware emisyon hesabı.
 * - FUEL/ENERGY: miktar × faktör / 1000 (faktör gCO2e/birim → tCO2e)
 * - EMBEDDED : miktar (ton) × faktör (tCO2e/ton) — doğrudan tCO2e
 */
export function calculateEmission(
  quantity: number,
  emissionFactor: number,
  scope: string = "SCOPE_1"
): number {
  if (scope === "SCOPE_3_EMBEDDED") {
    return quantity * emissionFactor;
  }
  return (quantity * emissionFactor) / 1000;
}

export function calculateCbamCost(
  totalEmissions: number,
  euEtsPrice: number,
  correctionFactor: number = CORRECTION_FACTOR
): number {
  return totalEmissions * euEtsPrice * correctionFactor;
}
