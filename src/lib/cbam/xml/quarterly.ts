import { isValidCbamGood } from "@/lib/cbam/is-valid-good";
import {
  NS_QUARTERLY,
  XSI,
  SCHEMA_VERSION_QUARTERLY,
  type CbamXmlContext,
  xe,
  normalizeReportStatus,
  quarterDates,
  renderGoodsXml,
  renderInstallationsXml,
  renderAggregatedEmissionsXml,
  computeAggregates,
} from "./shared";

/**
 * AB CBAM Geçiş Dönemi (Transitional regime, 2023-2025) çeyreklik rapor
 * XML üretici.
 *
 *   - Namespace : urn:ec.europa.eu:taxud:cbam:qr:v1
 *   - Versiyon  : QR-1.4
 *   - Kök eleman: <cbam:QuarterlyReport>
 *   - Dönem     : 3 ay (Q1=Oca-Mar, Q2=Nis-Haz, ...)
 *
 * Annual (kesin dönem) raporundan farkları:
 *   • <ReportingQuarter> alanı VAR (annual'da yok, onun yerine ReportingPeriod=CY)
 *   • <Verification> bloğu YOK (kesin dönemde zorunlu)
 *   • Declarant rolü: IMPORTER_REPRESENTATIVE
 *   • CbamGood içinde VerifiedByAccreditedVerifier YOK
 *
 * Geri dönen string BOM içermez ve UTF-8 olarak servis edilir.
 */
export function buildCbamQuarterlyXml(ctx: CbamXmlContext): string {
  const { report, company } = ctx;
  if (report.quarter == null) {
    throw new Error("buildCbamQuarterlyXml: quarter is required for QUARTERLY reports");
  }
  const quarter = report.quarter;
  const dates = quarterDates(report.year, quarter);

  // Hayalet/geçersiz ürünleri (UNKNOWN CN veya üretim=0) XML dışında bırak
  const records = ctx.records.filter(isValidCbamGood);

  // Ortak parçalar
  const goods = renderGoodsXml(records, company.sector, /* includeVerifiedFlag */ false);
  const installationsXml = renderInstallationsXml(records, company.country);
  const aggregates = computeAggregates(records, ctx.aggregates);
  const aggregatedXml = renderAggregatedEmissionsXml(
    aggregates,
    report.euEtsPrice,
    report.estimatedCbamCost
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<cbam:QuarterlyReport
  xmlns:cbam="${NS_QUARTERLY}"
  xmlns:xsi="${XSI}"
  xsi:schemaLocation="${NS_QUARTERLY} CBAM_QR_v${SCHEMA_VERSION_QUARTERLY}.xsd"
  schemaVersion="${SCHEMA_VERSION_QUARTERLY}">

  <cbam:ReportHeader>
    <cbam:ReportId>${xe(report.id)}</cbam:ReportId>
    <cbam:ReportingYear>${report.year}</cbam:ReportingYear>
    <cbam:ReportingQuarter>${quarter}</cbam:ReportingQuarter>
    <cbam:ReportingPeriodFrom>${dates.from}</cbam:ReportingPeriodFrom>
    <cbam:ReportingPeriodTo>${dates.to}</cbam:ReportingPeriodTo>
    <cbam:SubmissionDate>${new Date().toISOString()}</cbam:SubmissionDate>
    <cbam:ReportStatus>${normalizeReportStatus(report.status)}</cbam:ReportStatus>
    <cbam:Currency>EUR</cbam:Currency>
  </cbam:ReportHeader>

  <cbam:Declarant>
    <cbam:Name>${xe(company.name)}</cbam:Name>
    <cbam:IdentificationType>EORI</cbam:IdentificationType>
    <cbam:IdentificationNumber>${xe(company.taxId ?? "")}</cbam:IdentificationNumber>
    <cbam:Country>${xe(company.country ?? "TR")}</cbam:Country>
    <cbam:City>${xe(company.city ?? "")}</cbam:City>
    <cbam:SectorCode>${xe(company.sector ?? "OTHER")}</cbam:SectorCode>
    <cbam:Role>IMPORTER_REPRESENTATIVE</cbam:Role>
  </cbam:Declarant>

${aggregatedXml}

  <cbam:CbamGoods count="${goods.count}">
${goods.xml}
  </cbam:CbamGoods>

  <cbam:Installations count="${records.length}">
${installationsXml}
  </cbam:Installations>

  <cbam:Metadata>
    <cbam:Generator>CarbonIZ CBAM Reporting Platform</cbam:Generator>
    <cbam:GeneratorVersion>1.0</cbam:GeneratorVersion>
    <cbam:Note>
      Bu dosya AB CBAM Transitional Registry portalinin kabul ettigi
      QR-${SCHEMA_VERSION_QUARTERLY} XSD semasina uygun olarak uretilmistir.
      Portala yuklemeden once e-imza ile imzalanmasi onerilir.
      UnattributedUpstreamEmissions alanı, CN kodu atanmamış emisyon
      kayıtlarından gelen Scope 3 gömülü payı ifade eder; bilgi amaçlıdır.
    </cbam:Note>
  </cbam:Metadata>

</cbam:QuarterlyReport>
`;
}