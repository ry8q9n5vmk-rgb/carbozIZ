/**
 * Emisyon kaynak (scope + kategori) görünüm katmanı.
 *
 * Veritabanı ve API SCOPE_1, SCOPE_3_EMBEDDED, NATURAL_GAS, RAW_STEEL_BILLET
 * gibi enum-benzeri ham stringler tutar. Bu modül bu ham değerleri
 * Türkçe, insan-okunabilir etiketlere çevirir. UI katmanı (dashboard,
 * listeler, rozetler) burayı kullanmalı — asla ham enum render etmemeli.
 */

// Scope haritası: olası tüm varyantları aynı "Kapsam X" etiketine indirger.
const SCOPE_MAP: Record<string, string> = {
  SCOPE_1: "Kapsam 1",
  SCOPE_2: "Kapsam 2",
  SCOPE_3: "Kapsam 3",
  SCOPE_3_EMBEDDED: "Kapsam 3",
  SCOPE1: "Kapsam 1",
  SCOPE2: "Kapsam 2",
  SCOPE3: "Kapsam 3",
  S1: "Kapsam 1",
  S2: "Kapsam 2",
  S3: "Kapsam 3",
};

// Kategori haritası: yakıt/enerji + hammadde enum'larının Türkçe karşılıkları.
const CATEGORY_MAP: Record<string, string> = {
  // Scope 1/2 yakıt & enerji
  NATURAL_GAS: "Doğalgaz",
  DIESEL: "Dizel",
  FUEL_OIL: "Fuel Oil",
  LPG: "LPG",
  COAL: "Kömür",
  ELECTRICITY: "Elektrik",
  STEAM: "Buhar",
  OTHER: "Diğer",

  // Scope 3 / embedded hammadde örnekleri
  RAW_STEEL_BILLET: "Hammadde (Çelik Kütük)",
  RAW_STEEL_SCRAP: "Hammadde (Çelik Hurda)",
  RAW_IRON_ORE: "Hammadde (Demir Cevheri)",
  RAW_ALUMINUM: "Hammadde (Alüminyum)",
  RAW_ALUMINA: "Hammadde (Alümina)",
  RAW_CEMENT_CLINKER: "Hammadde (Çimento Klinker)",
  RAW_LIMESTONE: "Hammadde (Kireçtaşı)",
  RAW_MATERIAL: "Hammadde",
  EMBEDDED: "Gömülü / Hammadde",
};

const SCOPE_HINT: Record<string, string> = {
  "Kapsam 1": "Doğrudan emisyon",
  "Kapsam 2": "Dolaylı enerji",
  "Kapsam 3": "Gömülü / Hammadde",
};

export interface EmissionSource {
  /** "Kapsam 1" | "Kapsam 2" | "Kapsam 3" | "—" */
  scope: string;
  /** Türkçe kategori etiketi, örn. "Elektrik" | "Hammadde (Çelik Kütük)" | "Gömülü" */
  category: string;
  /** Scope kısa açıklaması, tooltip/subtitle için */
  hint: string;
  /** Badge metni, tek satırlık: "Kapsam 2 - Elektrik" */
  label: string;
}

/**
 * Ham scope + kategori değerlerini Türkçe etikete dönüştürür.
 *
 * Girdi herhangi bir formda olabilir:
 *   - ("SCOPE_2", "ELECTRICITY")           → "Kapsam 2 - Elektrik"
 *   - ("SCOPE_3_EMBEDDED", "RAW_STEEL_BILLET") → "Kapsam 3 - Hammadde (Çelik Kütük)"
 *   - ("SCOPE_3_EMBEDDED - RAW_STEEL_BILLET", undefined) → kombine string'i böler
 *   - (null, null)                          → "—"
 */
export function formatEmissionSource(
  rawScope: string | null | undefined,
  rawCategory?: string | null
): EmissionSource {
  // Kullanıcı birleşik string gönderdiyse (örn. "SCOPE_3_EMBEDDED - RAW_STEEL_BILLET")
  // onu parçala.
  let scopeKey = (rawScope ?? "").toString().trim().toUpperCase();
  let categoryKey = (rawCategory ?? "").toString().trim().toUpperCase();

  if (!categoryKey && scopeKey.includes(" - ")) {
    const [a, b] = scopeKey.split(" - ");
    scopeKey = a.trim();
    categoryKey = b.trim();
  } else if (!categoryKey && scopeKey.includes("__")) {
    const [a, b] = scopeKey.split("__");
    scopeKey = a.trim();
    categoryKey = b.trim();
  }

  const scopeLabel = SCOPE_MAP[scopeKey] ?? (scopeKey ? titleCase(scopeKey) : "—");
  const categoryLabel =
    CATEGORY_MAP[categoryKey] ?? (categoryKey ? titleCase(categoryKey) : "");

  const label = categoryLabel
    ? `${scopeLabel} - ${categoryLabel}`
    : scopeLabel;

  return {
    scope: scopeLabel,
    category: categoryLabel,
    hint: SCOPE_HINT[scopeLabel] ?? "",
    label,
  };
}

/** "RAW_STEEL_BILLET" → "Raw Steel Billet" — map dışı enum'lar için nazik fallback. */
function titleCase(raw: string): string {
  return raw
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
