import { isValidCbamGood } from "@/lib/cbam/is-valid-good";
import {
  NS_ANNUAL,
  XSI,
  SCHEMA_VERSION_ANNUAL,
  type CbamXmlContext,
  xe,
  normalizeReportStatus,
  annualDates,
  renderGoodsXml,
  renderInstallationsXml,
  renderAggregatedEmissionsXml,
  computeAggregates,
} from "./shared";

/**
 * AB CBAM Kesin Dönem (Definitive regime, 2026+) yıllık beyanname XML üretici.
 *
 *   - Namespace : urn:ec.europa.eu:taxud:cbam:ar:v1
 *   - Versiyon  : AR-2.0
 *   - Kök eleman: <cbam:AnnualCbamDeclaration>  (QuarterlyReport DEĞİL)
 *   - Dönem     : 12 ay (Ocak-Aralık)
 *
 * Quarterly'den farkları:
 *   • <ReportingQuarter> alanı YOK; <ReportingPeriod>CY</ReportingPeriod>
 *   • <RegimePhase>DEFINITIVE</RegimePhase> başlıkta
 *   • Declarant rolü: AUTHORISED_CBAM_DECLARANT (AuthorisedDeclarant elemanı)
 *   • CbamGood içinde <VerifiedByAccreditedVerifier> alanı VAR
 *   • <Verification> bloğu zorunlu (verifierId + verifierStatement)
 */
export function buildCbamAnnualXml(ctx: CbamXmlContext): string {
  const { report, company } = ctx;
  const dates = annualDates(report.year);

  // Hayalet/geçersiz ürünleri (UNKNOWN CN veya üretim=0) XML dışında bırak
  const records = ctx.records.filter(isValidCbamGood);

  // Ortak parçalar — annual modunda her CbamGood'a VerifiedByAccreditedVerifier
  // alanı eklenir.
  const goods = renderGoodsXml(records, company.sector, /* includeVerifiedFlag */ true);
  const installationsXml = renderInstallationsXml(records, company.country);
  const aggregates = computeAggregates(records, ctx.aggregates);
  const aggregatedXml = renderAggregatedEmissionsXml(
    aggregates,
    report.euEtsPrice,
    report.estimatedCbamCost
  );

  // Verification — kesin dönemde zorunludur. verifierId + statement boşsa
  // false döner; portal raporu reddeder ama route katmanı zaten SUBMITTED
  // statüsüne geçişte bu alanları zorunlu tutar.
  const vid = (report.verifierId ?? "").trim();
  const vstmt = (report.verifierStatement ?? "").trim();
  const verified = Boolean(vid && vstmt);
  const verificationXml = `  <cbam:Verification>
    <cbam:VerifiedByAccreditedVerifier>${verified ? "true" : "false"}</cbam:VerifiedByAccreditedVerifier>
    <cbam:VerifierId>${xe(vid)}</cbam:VerifierId>
    <cbam:VerifierStatement>${xe(vstmt)}</cbam:VerifierStatement>
  </cbam:Verification>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<cbam:AnnualCbamDeclaration
  xmlns:cbam="${NS_ANNUAL}"
  xmlns:xsi="${XSI}"
  xsi:schemaLocation="${NS_ANNUAL} CBAM_AR_v${SCHEMA_VERSION_ANNUAL}.xsd"
  schemaVersion="${SCHEMA_VERSION_ANNUAL}">

  <cbam:ReportHeader>
    <cbam:ReportId>${xe(report.id)}</cbam:ReportId>
    <cbam:ReportingYear>${report.year}</cbam:ReportingYear>
    <cbam:ReportingPeriod>CY</cbam:ReportingPeriod>
    <cbam:ReportingPeriodFrom>${dates.from}</cbam:ReportingPeriodFrom>
    <cbam:ReportingPeriodTo>${dates.to}</cbam:ReportingPeriodTo>
    <cbam:SubmissionDate>${new Date().toISOString()}</cbam:SubmissionDate>
    <cbam:ReportStatus>${normalizeReportStatus(report.status)}</cbam:ReportStatus>
    <cbam:RegimePhase>DEFINITIVE</cbam:RegimePhase>
    <cbam:Currency>EUR</cbam:Currency>
  </cbam:ReportHeader>

  <cbam:AuthorisedDeclarant>
    <cbam:Name>${xe(company.name)}</cbam:Name>
    <cbam:IdentificationType>EORI</cbam:IdentificationType>
    <cbam:IdentificationNumber>${xe(company.taxId ?? "")}</cbam:IdentificationNumber>
    <cbam:Country>${xe(company.country ?? "TR")}</cbam:Country>
    <cbam:City>${xe(company.city ?? "")}</cbam:City>
    <cbam:SectorCode>${xe(company.sector ?? "OTHER")}</cbam:SectorCode>
    <cbam:Role>AUTHORISED_CBAM_DECLARANT</cbam:Role>
  </cbam:AuthorisedDeclarant>

${aggregatedXml}

  <cbam:CbamGoods count="${goods.count}">
${goods.xml}
  </cbam:CbamGoods>

  <cbam:Installations count="${records.length}">
${installationsXml}
  </cbam:Installations>

${verificationXml}

  <cbam:Metadata>
    <cbam:Generator>CarbonIZ CBAM Reporting Platform</cbam:Generator>
    <cbam:GeneratorVersion>1.0</cbam:GeneratorVersion>
    <cbam:Note>
      Bu dosya AB CBAM Kesin Donem (2026+) Annual Declaration sablonuna uygundur.
      Namespace: urn:ec.europa.eu:taxud:cbam:ar:v1 (AR-${SCHEMA_VERSION_ANNUAL}).
      Portala yuklemeden once akredite dogrulayici tarafindan imzalanmalidir.
    </cbam:Note>
  </cbam:Metadata>

</cbam:AnnualCbamDeclaration>
`;
}
