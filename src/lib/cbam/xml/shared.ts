/**
 * CBAM XML builder — paylaşılan tipler, sabitler ve render parçaları.
 *
 * Quarterly (geçiş dönemi 2023-2025) ve Annual (kesin dönem 2026+) raporları
 * üst-sarmalayıcı dışında neredeyse aynıdır. Bu dosya ortak işleri toplar:
 *
 *   • XSD namespace'leri ve şema versiyonları
 *   • CbamXmlContext tipi (route'lardan gelen veri sözleşmesi)
 *   • XML escape + sayı formatlama + tarih + statü helper'ları
 *   • Source stream / unit / emission-type haritaları
 *   • <CbamGood> ürün gruplama (`aggregateGoodsByCn`)
 *   • Tek bir <CbamGood> bloğu render'ı (`renderCbamGood`)
 *   • <Installation> bloğu render'ı (`renderInstallationsXml`)
 *   • <AggregatedEmissions> bloğu render'ı (`renderAggregatedEmissions`)
 *   • <Metadata> bloğu render'ı
 *
 * `quarterly.ts` ve `annual.ts` sadece üst-sarmalayıcı XML'i üretip bu
 * helper'ları parça parça çağırır.
 */

import { getCnCode, type CnCode } from "@/lib/cn-codes";

// ---------------------------------------------------------------------------
// XSD constants
// ---------------------------------------------------------------------------

export const NS_QUARTERLY = "urn:ec.europa.eu:taxud:cbam:qr:v1";
export const NS_ANNUAL = "urn:ec.europa.eu:taxud:cbam:ar:v1";
export const XSI = "http://www.w3.org/2001/XMLSchema-instance";

/** Geçiş dönemi (Transitional regime) çeyreklik raporu şeması. */
export const SCHEMA_VERSION_QUARTERLY = "1.4";
/** Kesin dönem (Definitive regime) yıllık beyanname şeması. */
export const SCHEMA_VERSION_ANNUAL = "2.0";

// ---------------------------------------------------------------------------
// Public context tipi (route → builder veri sözleşmesi)
// ---------------------------------------------------------------------------

export interface CbamXmlContext {
  report: {
    id: string;
    year: number;
    quarter: number | null;
    reportType?: "QUARTERLY" | "ANNUAL";
    totalEmbeddedEmissions: number;
    estimatedCbamCost: number;
    euEtsPrice: number;
    status: string; // DRAFT | SUBMITTED (legacy: FINAL)
    verifierId?: string | null;
    verifierStatement?: string | null;
    createdAt: Date;
  };
  /**
   * <AggregatedEmissions> bloğu için "TÜM" emisyon kayıtlarından türetilmiş
   * toplamlar. Eğer context'e gönderilmezse builder, `records` (filtrelenmiş)
   * üzerinden hesaplar. Pratikte route katmanı her zaman bunu gönderir
   * — böylece CN kodu girilmemiş tesislerin Scope 3 gömülü emisyonu XML
   * toplamından düşmez. `unattributedScope3`, <CbamGood> ürünlerine
   * atfedilemeyen Scope 3 payının bilgi amaçlı özeti.
   */
  aggregates?: {
    scope1: number;
    scope2: number;
    scope3: number;
    total: number;
    productionTons: number;
    unattributedScope3: number;
  };
  company: {
    name: string;
    sector: string | null;
    taxId: string | null;
    country: string | null;
    city: string | null;
  };
  records: CbamXmlRecord[];
}

export interface CbamXmlRecord {
  id: string;
  year: number;
  month: number;
  productionTons: number;
  productCnCode: string | null;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal: number;
  facility: {
    name: string;
    city: string | null;
  };
  entries: Array<{
    id: string;
    category: string;
    scope: string;
    quantity: number;
    unit: string;
    emissionFactor: number;
    calculatedEmission: number;
    attachments: Array<{
      id: string;
      fileName: string;
      fileType: string;
      fileSize: number;
    }>;
  }>;
}

// ---------------------------------------------------------------------------
// Format helper'ları
// ---------------------------------------------------------------------------

/** XML içindeki karakterleri güvenli biçimde escape eder. */
export function xe(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Tek noktada toFixed — finite kontrolü ile. */
export function num(n: number, decimals = 3): string {
  if (!isFinite(n)) return "0";
  return n.toFixed(decimals);
}

/**
 * Rapor statüsünü XML'de kullanılan resmi değere normalize eder:
 *   DRAFT     → DRAFT
 *   SUBMITTED → SUBMITTED
 *   FINAL (legacy) → SUBMITTED
 *   diğer → DRAFT (defansif varsayılan)
 */
export function normalizeReportStatus(s: string | null | undefined): "DRAFT" | "SUBMITTED" {
  const v = (s ?? "").toUpperCase();
  if (v === "SUBMITTED" || v === "FINAL") return "SUBMITTED";
  return "DRAFT";
}

// ---------------------------------------------------------------------------
// Tarih helper'ları
// ---------------------------------------------------------------------------

export interface PeriodDates {
  from: string; // YYYY-MM-DD
  to: string;
}

export function quarterDates(year: number, quarter: number): PeriodDates {
  const startMonth = (quarter - 1) * 3;
  const endMonth = quarter * 3;
  const start = new Date(Date.UTC(year, startMonth, 1));
  const end = new Date(Date.UTC(year, endMonth, 0));
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

export function annualDates(year: number): PeriodDates {
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

// ---------------------------------------------------------------------------
// Source stream / unit / emission-type haritaları
// ---------------------------------------------------------------------------

/**
 * AB CBAM portalının kabul ettiği GHG kategorisine haritalar.
 * Scope 1 → DIRECT, Scope 2 → INDIRECT (elektrik kaynaklı),
 * Scope 3 (satın alınan hammadde) → EMBEDDED_UPSTREAM.
 */
export function mapEmissionType(scope: string): "DIRECT" | "INDIRECT" | "EMBEDDED_UPSTREAM" {
  if (scope === "SCOPE_1") return "DIRECT";
  if (scope === "SCOPE_3_EMBEDDED") return "EMBEDDED_UPSTREAM";
  return "INDIRECT";
}

/**
 * Yakıt/faaliyet kategorisini IPCC/CBAM kaynak tiplerine haritalar.
 * RAW_* kodları, CBAM Annex III "precursor input" akışlarına karşılık gelir.
 */
export const SOURCE_STREAM_MAP: Record<string, { code: string; label: string }> = {
  NATURAL_GAS: { code: "NG", label: "Natural gas combustion" },
  DIESEL: { code: "DSL", label: "Diesel combustion" },
  FUEL_OIL: { code: "HFO", label: "Fuel oil combustion" },
  LPG: { code: "LPG", label: "Liquefied petroleum gas" },
  COAL: { code: "COAL", label: "Coal combustion" },
  ELECTRICITY: { code: "ELEC", label: "Purchased electricity" },
  STEAM: { code: "STEAM", label: "Purchased heat/steam" },
  OTHER: { code: "OTHER", label: "Other source" },
  // Precursor / satın alınan hammaddeler (Scope 3 embedded)
  RAW_STEEL_BILLET: { code: "PRE-STL-BLT", label: "Purchased steel billet (precursor)" },
  RAW_SCRAP_STEEL: { code: "PRE-STL-SCR", label: "Purchased steel scrap (precursor)" },
  RAW_IRON_ORE: { code: "PRE-FE-ORE", label: "Iron ore input (precursor)" },
  RAW_COKE: { code: "PRE-COKE", label: "Metallurgical coke (precursor)" },
  RAW_LIMESTONE: { code: "PRE-LMS", label: "Limestone / flux (precursor)" },
  RAW_ALUMINA: { code: "PRE-ALO", label: "Alumina Al2O3 (precursor)" },
  RAW_BAUXITE: { code: "PRE-BXT", label: "Bauxite ore (precursor)" },
  RAW_ALUMINUM_INGOT: { code: "PRE-AL-ING", label: "Primary aluminium ingot (precursor)" },
  RAW_FERROALLOY: { code: "PRE-FEA", label: "Ferroalloy (precursor)" },
  RAW_OTHER: { code: "PRE-OTHER", label: "Other purchased precursor" },
};

export const UNIT_MAP: Record<string, string> = {
  M3: "Nm3",
  KWH: "kWh",
  LITER: "l",
  KG: "kg",
  TON: "t",
};

// ---------------------------------------------------------------------------
// CbamGood gruplama + render
// ---------------------------------------------------------------------------

/** Aynı CN kodlu kayıtların CBAM ürün satırına toplanmış halidir. */
export interface CbamGoodAggregate {
  cn: string;
  productionTons: number;
  directEm: number;
  indirectEm: number;
  upstreamEm: number;
  recordIds: string[];
}

/**
 * Filtrelenmiş kayıtları (isValidCbamGood'dan geçenler) CN koduna göre grupla.
 * Aynı CN kodlu birden çok ay/tesis kaydı tek bir <CbamGood> bloğunda toplanır.
 */
export function aggregateGoodsByCn(records: CbamXmlRecord[]): Map<string, CbamGoodAggregate> {
  const map = new Map<string, CbamGoodAggregate>();
  for (const r of records) {
    // Records `isValidCbamGood` ile pre-filtreli olduğundan CN her zaman
    // geçerli bir string'dir; yine de emniyet için trim uygulanır.
    const cn = (r.productCnCode ?? "").trim();
    if (!cn || cn.toUpperCase() === "UNKNOWN") continue;
    const current = map.get(cn) ?? {
      cn,
      productionTons: 0,
      directEm: 0,
      indirectEm: 0,
      upstreamEm: 0,
      recordIds: [],
    };
    current.productionTons += r.productionTons || 0;
    current.directEm += r.scope1Total;
    current.indirectEm += r.scope2Total;
    current.upstreamEm += r.embeddedTotal || 0;
    current.recordIds.push(r.id);
    map.set(cn, current);
  }
  return map;
}

/**
 * Tek bir <CbamGood> bloğunu render eder.
 *
 * Annual XML her bloğun sonuna `<VerifiedByAccreditedVerifier>false</...>`
 * ekler (kesin dönem zorunluluğu); Quarterly bunu eklemez. `verifiedFlag`
 * parametresi bu farkı yönetir.
 */
export function renderCbamGood(args: {
  good: CbamGoodAggregate;
  index: number;
  cnMeta: CnCode | undefined;
  fallbackSector: string | null;
  /** Annual XML için true; Quarterly XML için false. */
  includeVerifiedFlag: boolean;
}): string {
  const { good: g, index, cnMeta, fallbackSector, includeVerifiedFlag } = args;
  const totalEm = g.directEm + g.indirectEm + g.upstreamEm;
  const intensity = g.productionTons > 0 ? totalEm / g.productionTons : 0;
  const verifiedLine = includeVerifiedFlag
    ? `\n      <cbam:VerifiedByAccreditedVerifier>false</cbam:VerifiedByAccreditedVerifier>`
    : "";

  return `    <cbam:CbamGood goodSequence="${index + 1}">
      <cbam:CnCode>${xe(g.cn)}</cbam:CnCode>
      <cbam:CnCodeDescription>${xe(cnMeta?.description ?? cnMeta?.label ?? "")}</cbam:CnCodeDescription>
      <cbam:ProductSector>${xe(cnMeta?.sector ?? fallbackSector ?? "OTHER")}</cbam:ProductSector>
      <cbam:ProducedQuantity unit="t">${num(g.productionTons, 3)}</cbam:ProducedQuantity>
      <cbam:EmbeddedEmissions>
        <cbam:DirectEmissions unit="tCO2e">${num(g.directEm, 3)}</cbam:DirectEmissions>
        <cbam:IndirectEmissions unit="tCO2e">${num(g.indirectEm, 3)}</cbam:IndirectEmissions>
        <cbam:UpstreamEmissions unit="tCO2e">${num(g.upstreamEm, 3)}</cbam:UpstreamEmissions>
        <cbam:TotalEmissions unit="tCO2e">${num(totalEm, 3)}</cbam:TotalEmissions>
        <cbam:SpecificEmbeddedEmissions unit="tCO2e/t">${num(intensity, 4)}</cbam:SpecificEmbeddedEmissions>
      </cbam:EmbeddedEmissions>
      <cbam:DeterminationMethod>CALCULATION_BASED</cbam:DeterminationMethod>${verifiedLine}
    </cbam:CbamGood>`;
}

/**
 * `<CbamGoods>` bloğu — gruplandırma + her bir <CbamGood> bloğunu render eder.
 */
export function renderGoodsXml(
  records: CbamXmlRecord[],
  fallbackSector: string | null,
  includeVerifiedFlag: boolean
): { xml: string; count: number } {
  const goods = aggregateGoodsByCn(records);
  const xml = Array.from(goods.values())
    .map((g, idx) =>
      renderCbamGood({
        good: g,
        index: idx,
        cnMeta: getCnCode(g.cn),
        fallbackSector,
        includeVerifiedFlag,
      })
    )
    .join("\n");
  return { xml, count: goods.size };
}

// ---------------------------------------------------------------------------
// Installation + SourceStream render
// ---------------------------------------------------------------------------

/**
 * Bir EmissionEntry'yi <SourceStream> bloğuna render eder.
 * Embedded (Scope 3) entry için faktör birimi `tCO2e/t`, diğerleri için
 * `kgCO2e/unit` olarak işaretlenir — portal şeması bunu bekler.
 */
function renderSourceStream(
  entry: CbamXmlRecord["entries"][number],
  index: number
): string {
  const stream = SOURCE_STREAM_MAP[entry.category] ?? SOURCE_STREAM_MAP.OTHER;
  const isEmbedded = entry.scope === "SCOPE_3_EMBEDDED";
  const factorUnit = isEmbedded ? "tCO2e/t" : "kgCO2e/unit";

  const attachmentsXml = entry.attachments.length
    ? `          <cbam:SupportingDocuments>
${entry.attachments
  .map(
    (a) => `            <cbam:Document>
              <cbam:DocumentReference>${xe(a.id)}</cbam:DocumentReference>
              <cbam:DocumentName>${xe(a.fileName)}</cbam:DocumentName>
              <cbam:MimeType>${xe(a.fileType)}</cbam:MimeType>
              <cbam:SizeBytes>${a.fileSize}</cbam:SizeBytes>
            </cbam:Document>`
  )
  .join("\n")}
          </cbam:SupportingDocuments>`
    : "";

  return `        <cbam:SourceStream streamSequence="${index + 1}">
          <cbam:SourceStreamCode>${xe(stream.code)}</cbam:SourceStreamCode>
          <cbam:SourceStreamDescription>${xe(stream.label)}</cbam:SourceStreamDescription>
          <cbam:EmissionType>${mapEmissionType(entry.scope)}</cbam:EmissionType>
          <cbam:ActivityData unit="${xe(UNIT_MAP[entry.unit] ?? entry.unit)}">${num(entry.quantity, 3)}</cbam:ActivityData>
          <cbam:EmissionFactor unit="${factorUnit}">${num(entry.emissionFactor, 4)}</cbam:EmissionFactor>
          <cbam:CalculatedEmissions unit="tCO2e">${num(entry.calculatedEmission, 3)}</cbam:CalculatedEmissions>
${attachmentsXml}
        </cbam:SourceStream>`;
}

/**
 * `<Installations>` bloğu — quarterly + annual aynı yapıyı kullanır.
 * Her installation bir EmissionRecord'a karşılık gelir (ay × tesis).
 */
export function renderInstallationsXml(
  records: CbamXmlRecord[],
  companyCountry: string | null
): string {
  return records
    .map((r, idx) => {
      const sourceStreamsXml = r.entries
        .map((e, eIdx) => renderSourceStream(e, eIdx))
        .join("\n");

      return `    <cbam:Installation installationSequence="${idx + 1}">
      <cbam:InstallationName>${xe(r.facility.name)}</cbam:InstallationName>
      <cbam:City>${xe(r.facility.city ?? "")}</cbam:City>
      <cbam:Country>${xe(companyCountry ?? "TR")}</cbam:Country>
      <cbam:ReportingMonth>${r.year}-${String(r.month).padStart(2, "0")}</cbam:ReportingMonth>
      <cbam:ProductionTons unit="t">${num(r.productionTons, 3)}</cbam:ProductionTons>
      <cbam:ProductCnCode>${xe(r.productCnCode ?? "")}</cbam:ProductCnCode>
      <cbam:MonthlyEmissions>
        <cbam:Scope1 unit="tCO2e">${num(r.scope1Total, 3)}</cbam:Scope1>
        <cbam:Scope2 unit="tCO2e">${num(r.scope2Total, 3)}</cbam:Scope2>
        <cbam:Scope3Embedded unit="tCO2e">${num(r.embeddedTotal || 0, 3)}</cbam:Scope3Embedded>
      </cbam:MonthlyEmissions>
      <cbam:SourceStreams>
${sourceStreamsXml}
      </cbam:SourceStreams>
    </cbam:Installation>`;
    })
    .join("\n");
}

// ---------------------------------------------------------------------------
// AggregatedEmissions bloğu
// ---------------------------------------------------------------------------

interface AggregateValues {
  totalProduction: number;
  totalDirect: number;
  totalIndirect: number;
  totalUpstream: number;
  totalEmissions: number;
  overallIntensity: number;
  unattributedScope3: number;
}

/**
 * Aggregate toplamlarını öncelikle `ctx.aggregates`'ten al — bu, CN kodsuz
 * kayıtların Scope 3 gömülü payını da kapsar. Yoksa (eski çağrılar) temiz
 * records üzerinden hesapla.
 */
export function computeAggregates(
  records: CbamXmlRecord[],
  ctxAggregates: CbamXmlContext["aggregates"]
): AggregateValues {
  const totalProduction = ctxAggregates
    ? ctxAggregates.productionTons
    : records.reduce((s, r) => s + (r.productionTons || 0), 0);
  const totalDirect = ctxAggregates
    ? ctxAggregates.scope1
    : records.reduce((s, r) => s + r.scope1Total, 0);
  const totalIndirect = ctxAggregates
    ? ctxAggregates.scope2
    : records.reduce((s, r) => s + r.scope2Total, 0);
  const totalUpstream = ctxAggregates
    ? ctxAggregates.scope3
    : records.reduce((s, r) => s + (r.embeddedTotal || 0), 0);
  const totalEmissions = ctxAggregates
    ? ctxAggregates.total
    : totalDirect + totalIndirect + totalUpstream;
  const overallIntensity = totalProduction > 0 ? totalEmissions / totalProduction : 0;
  const unattributedScope3 = ctxAggregates?.unattributedScope3 ?? 0;

  return {
    totalProduction,
    totalDirect,
    totalIndirect,
    totalUpstream,
    totalEmissions,
    overallIntensity,
    unattributedScope3,
  };
}

export function renderAggregatedEmissionsXml(
  agg: AggregateValues,
  euEtsPrice: number,
  estimatedCbamCost: number
): string {
  return `  <cbam:AggregatedEmissions>
    <cbam:TotalProduction unit="t">${num(agg.totalProduction, 3)}</cbam:TotalProduction>
    <cbam:TotalDirectEmissions unit="tCO2e">${num(agg.totalDirect, 3)}</cbam:TotalDirectEmissions>
    <cbam:TotalIndirectEmissions unit="tCO2e">${num(agg.totalIndirect, 3)}</cbam:TotalIndirectEmissions>
    <cbam:TotalUpstreamEmissions unit="tCO2e">${num(agg.totalUpstream, 3)}</cbam:TotalUpstreamEmissions>
    <cbam:TotalEmbeddedEmissions unit="tCO2e">${num(agg.totalEmissions, 3)}</cbam:TotalEmbeddedEmissions>
    <cbam:UnattributedUpstreamEmissions unit="tCO2e">${num(agg.unattributedScope3, 3)}</cbam:UnattributedUpstreamEmissions>
    <cbam:AverageSpecificEmissions unit="tCO2e/t">${num(agg.overallIntensity, 4)}</cbam:AverageSpecificEmissions>
    <cbam:EuEtsReferencePrice unit="EUR/tCO2e">${num(euEtsPrice, 2)}</cbam:EuEtsReferencePrice>
    <cbam:EstimatedCbamCost unit="EUR">${num(estimatedCbamCost, 2)}</cbam:EstimatedCbamCost>
  </cbam:AggregatedEmissions>`;
}

// ---------------------------------------------------------------------------
// is-valid-good — backward-compat re-export. Yeni kod doğrudan
// `@/lib/cbam/is-valid-good`'tan import etmeli.
// ---------------------------------------------------------------------------

export { isValidCbamGood } from "@/lib/cbam/is-valid-good";
