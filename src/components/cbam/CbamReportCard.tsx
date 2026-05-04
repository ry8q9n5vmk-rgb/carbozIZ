"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  Download,
  Euro,
  FileCode,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  TrendingUp,
} from "lucide-react";
import { formatNumber } from "@/lib/format/number";
import { formatCurrency } from "@/lib/format/currency";
import { apiPatch, ApiError, downloadFile } from "@/lib/client/api";
import type { EoriValidationResult } from "@/lib/eori";
import { CbamReportAttachmentsList } from "./CbamReportAttachmentsList";
import {
  SubmitVerifierDialog,
  type VerifierFormValues,
} from "./SubmitVerifierDialog";
import type { CbamReportRow } from "./types";

/**
 * Tek bir CBAM raporu kartı — KPI'lar, refresh banner'ı, PDF/XML indirme,
 * Submit (verifier dialog dahil), Ekler expandable.
 *
 * Tüm aksiyonlar burada (apiPatch + downloadFile + SWR mutate). Üst sayfa
 * sadece liste verisi + EORI durumu geçer.
 */
export function CbamReportCard({
  report,
  eori,
}: {
  report: CbamReportRow;
  eori: EoriValidationResult;
}) {
  const { mutate } = useSWRConfig();
  const router = useRouter();

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingXml, setDownloadingXml] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifierDialogOpen, setVerifierDialogOpen] = useState(false);
  const [attachmentsExpanded, setAttachmentsExpanded] = useState(false);

  const isFinalized = report.status === "SUBMITTED" || report.status === "FINAL";
  const annual = report.year >= 2026;

  const refreshAfterMutation = async () => {
    await mutate("/api/cbam");
    router.refresh();
  };

  // ----- Refresh (recalc) -----
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await apiPatch(`/api/cbam/${report.id}`, { recalc: true });
      toast.success("Rapor güncel verilerle yeniden hesaplandı.");
      await refreshAfterMutation();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Rapor yenilenemedi"
      );
    } finally {
      setRefreshing(false);
    }
  };

  // ----- PDF / XML download -----
  const handleDownloadPdf = async () => {
    if (!eori.valid) {
      toast.error(`Geçerli bir EORI numarası girmelisiniz. ${eori.error ?? ""}`.trim());
      return;
    }
    setDownloadingPdf(true);
    try {
      await downloadFile(`/api/cbam/${report.id}/pdf`, `CBAM_Rapor_${report.id}.pdf`);
      toast.success("PDF indirildi");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "İndirme başarısız");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadXml = async () => {
    if (!eori.valid) {
      toast.error(`Geçerli bir EORI numarası girmelisiniz. ${eori.error ?? ""}`.trim());
      return;
    }
    setDownloadingXml(true);
    try {
      await downloadFile(`/api/cbam/${report.id}/xml`, `CBAM_QR_${report.id}.xml`);
      toast.success("AB portalı uyumlu XML indirildi");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "XML indirme başarısız");
    } finally {
      setDownloadingXml(false);
    }
  };

  // ----- Submit (with optional verifier dialog) -----
  const submitReport = async (extraPayload: Partial<VerifierFormValues> = {}) => {
    setSubmitting(true);
    try {
      await apiPatch(`/api/cbam/${report.id}`, {
        status: "SUBMITTED",
        ...extraPayload,
      });
      toast.success("Rapor gönderildi (SUBMITTED)");
      await refreshAfterMutation();
      return true;
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Rapor gönderilemedi"
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitClick = async () => {
    const hasVerifier = Boolean(report.verifierId && report.verifierStatement);
    if (annual && !hasVerifier) {
      // Annual + verifier yok → önce küçük dialog
      setVerifierDialogOpen(true);
      return;
    }
    await submitReport();
  };

  const handleVerifierSubmit = async (values: VerifierFormValues) => {
    const ok = await submitReport(values);
    if (ok) setVerifierDialogOpen(false);
  };

  return (
    <>
      <Card className="bg-[#1E293B] border-gray-700 hover:border-gray-600 transition-colors">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-400" />
              {report.year}{" "}
              {report.reportType === "ANNUAL" || !report.quarter
                ? "Yıllık Beyanname"
                : `Q${report.quarter} (${
                    ["Ocak-Mart", "Nisan-Haziran", "Temmuz-Eylül", "Ekim-Aralık"][
                      report.quarter - 1
                    ]
                  })`}
            </CardTitle>
            <div className="flex items-center gap-2">
              {report.needsRefresh && (
                <Badge
                  className="bg-amber-500/15 text-amber-300 border-amber-500/30 border flex items-center gap-1"
                  title={`Emisyon verileri güncellendi. Canlı toplam: ${formatNumber(report.liveTotal ?? 0)} tCO₂e · ${formatCurrency(report.liveCost ?? 0)}`}
                >
                  <RefreshCw className="h-3 w-3" />
                  Yeniden Üretim Bekliyor
                </Badge>
              )}
              <Badge
                className={
                  isFinalized
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-yellow-500/20 text-yellow-400"
                }
              >
                {isFinalized ? "Gönderildi" : "Taslak"}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-[#0F172A] rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Toplam Gömülü Emisyon</p>
              <p className="text-lg font-bold text-white flex items-center gap-1">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                {formatNumber(report.totalEmbeddedEmissions)}
                <span className="text-xs text-gray-400 font-normal">tonCO2e</span>
              </p>
            </div>
            <div className="p-3 bg-[#0F172A] rounded-lg">
              <p className="text-xs text-gray-400 mb-1">Tahmini CBAM Maliyeti</p>
              <p className="text-lg font-bold text-white flex items-center gap-1">
                <Euro className="h-4 w-4 text-blue-400" />
                {formatCurrency(report.estimatedCbamCost)}
              </p>
            </div>
          </div>

          <div className="text-xs text-gray-500">
            AB ETS Fiyatı: {report.euEtsPrice} EUR/ton · Oluşturulma:{" "}
            {new Date(report.createdAt).toLocaleDateString("tr-TR")}
          </div>

          {report.needsRefresh && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2 flex items-start gap-2 text-xs text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-400" />
              <div className="space-y-1.5">
                <p>
                  Rapor oluşturulduktan sonra emisyon verileri değişti. Güncel
                  toplam{" "}
                  <span className="font-semibold text-white">
                    {formatNumber(report.liveTotal ?? 0)} tCO₂e
                  </span>{" "}
                  ·{" "}
                  <span className="font-semibold text-white">
                    {formatCurrency(report.liveCost ?? 0)}
                  </span>
                  . Yeni PDF/XML indirmeden önce raporu yenileyin.
                </p>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-100 disabled:opacity-60"
                >
                  {refreshing ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  Raporu Yenile
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              size="sm"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="flex-1 min-w-[140px] bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {downloadingPdf ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Hazırlanıyor...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-3.5 w-3.5" />
                  PDF İndir
                </>
              )}
            </Button>
            <Button
              size="sm"
              onClick={handleDownloadXml}
              disabled={downloadingXml}
              className="flex-1 min-w-[200px] bg-blue-600 hover:bg-blue-700 text-white"
              title="AB CBAM Transitional Registry portalına yüklenebilen XSD uyumlu XML"
            >
              {downloadingXml ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  XML hazırlanıyor...
                </>
              ) : (
                <>
                  <FileCode className="mr-2 h-3.5 w-3.5" />
                  AB Portalı Uyumlu XML İndir
                </>
              )}
            </Button>
            {!isFinalized && (
              <Button
                size="sm"
                variant="outline"
                disabled={submitting}
                className="border-gray-600 text-gray-300 hover:text-white hover:bg-white/5 disabled:opacity-60"
                onClick={handleSubmitClick}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    Kaydediliyor…
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-3.5 w-3.5" />
                    Gönder (Submit)
                  </>
                )}
              </Button>
            )}
          </div>

          <CbamReportAttachmentsList
            reportId={report.id}
            expanded={attachmentsExpanded}
            onToggle={() => setAttachmentsExpanded((prev) => !prev)}
          />
        </CardContent>
      </Card>

      <SubmitVerifierDialog
        open={verifierDialogOpen}
        onOpenChange={setVerifierDialogOpen}
        defaultValues={{
          verifierId: report.verifierId ?? "",
          verifierStatement: report.verifierStatement ?? "",
        }}
        onSubmit={handleVerifierSubmit}
      />
    </>
  );
}
