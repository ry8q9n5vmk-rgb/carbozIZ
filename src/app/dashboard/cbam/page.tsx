"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Plus } from "lucide-react";
import { useApi } from "@/lib/client/use-api";
import { validateEori } from "@/lib/eori";
import { CbamReportCard } from "@/components/cbam/CbamReportCard";
import { NewCbamReportDialog } from "@/components/cbam/NewCbamReportDialog";
import type { CbamReportRow } from "@/components/cbam/types";

/**
 * CBAM Raporları sayfası — thin orchestrator.
 *
 * Sorumluluklar:
 *   • Raporlar listesini SWR ile çek (`/api/cbam`)
 *   • Şirket EORI'sini Settings GET'inden çek (rapor üretimi için zorunlu)
 *   • Yeni rapor diyaloğu state'i
 *   • Liste görünümü (boş / yükleniyor / hata / kart grid)
 *
 * Her rapor kartının kendi aksiyonları (PDF/XML download, recalc, submit,
 * attachments expand) `CbamReportCard` içinde — sayfa onlarla ilgilenmez.
 */

interface SettingsResponse {
  company: { taxId: string | null } | null;
}

export default function CbamPage() {
  const [open, setOpen] = useState(false);

  const {
    data: reports = [],
    isLoading,
    error,
    refresh,
  } = useApi<CbamReportRow[]>("/api/cbam");

  const { data: settings } = useApi<SettingsResponse>("/api/settings");
  const companyTaxId = settings?.company?.taxId ?? null;
  const eoriCheck = validateEori(companyTaxId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">CBAM Raporları</h1>
          <p className="text-sm text-gray-400 sm:text-base">
            AB Karbon Sınır Düzenleme Mekanizması raporlarınızı oluşturun
          </p>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700"
        >
          <Plus className="mr-2 h-4 w-4" /> Rapor Oluştur
        </Button>
        <NewCbamReportDialog
          open={open}
          onOpenChange={setOpen}
          companyTaxId={companyTaxId}
        />
      </div>

      {isLoading ? (
        <div className="text-center text-gray-400 py-12">Yükleniyor...</div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-red-400 mb-2 text-sm">Raporlar yüklenemedi.</p>
          <button
            onClick={() => refresh()}
            className="text-xs text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
          >
            Yeniden dene
          </button>
        </div>
      ) : reports.length === 0 ? (
        <Card className="bg-[#1E293B] border-gray-700">
          <CardContent className="py-12 text-center text-gray-400">
            <FileText className="h-12 w-12 mx-auto mb-3 text-gray-600" />
            <p>Henüz CBAM raporu oluşturulmamış</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((r) => (
            <CbamReportCard key={r.id} report={r} eori={eoriCheck} />
          ))}
        </div>
      )}
    </div>
  );
}
