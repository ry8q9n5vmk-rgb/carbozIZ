"use client";

import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Paperclip } from "lucide-react";
import { formatNumber } from "@/lib/format/number";
import { MONTH_LABELS } from "@/lib/labels/months";
import { STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/lib/labels/status";
import { type EmissionStatus } from "@/lib/permissions";
import { apiPatch, apiDelete, ApiError } from "@/lib/client/api";
import { EmissionRowActions } from "./EmissionRowActions";
import type { EmissionRecordRow } from "./types";

/**
 * Emisyon kayıtları tablosu — yalnızca render + iki async aksiyonu (statü
 * geçişi, silme) yönetir. Liste verisi caller'dan (sayfa) gelir; mutation
 * sonrası SWR cache'i prefix-bazlı invalidate edilir → liste otomatik yenilenir.
 *
 * "Eksik veri" sinyali (CN/üretim) her satırda inline gösterilir; AB CBAM
 * portalı bu iki alanı zorunlu kıldığı için kullanıcının dikkatine sunulur.
 */
export function EmissionsTable({
  records,
  loading,
  hasAnyRecord,
  role,
  writable,
  admin,
}: {
  records: EmissionRecordRow[];
  loading: boolean;
  /** Filtre öncesi toplam kayıt sayısı > 0 mı? Boş-state mesajını ayırt etmek için. */
  hasAnyRecord: boolean;
  role: string | undefined;
  writable: boolean;
  admin: boolean;
}) {
  const { mutate } = useSWRConfig();
  const router = useRouter();

  // Mutation sonrası: emisyon listesi (filtre varyantları dahil) +
  // tesisler GET'i (incompleteRecords sayacı için) yenilenir.
  const invalidate = async () => {
    await Promise.all([
      mutate((k) => typeof k === "string" && k.startsWith("/api/emissions")),
      mutate("/api/facilities"),
    ]);
    router.refresh();
  };

  const handleStatusChange = async (id: string, status: EmissionStatus) => {
    try {
      await apiPatch(`/api/emissions/${id}/status`, { status });
      await invalidate();
      toast.success(`Durum güncellendi: ${STATUS_LABELS[status]}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Durum değiştirilemedi");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
    try {
      await apiDelete(`/api/emissions?id=${id}`);
      await invalidate();
      toast.success("Kayıt silindi");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Silinemedi");
    }
  };

  return (
    <Card className="bg-[#1E293B] border-gray-700">
      <CardContent className="p-0">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Yükleniyor...</div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            {hasAnyRecord ? "Bu filtreye uyan kayıt yok" : "Henüz emisyon kaydı yok"}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-gray-700 hover:bg-transparent">
                <TableHead className="text-gray-400">Tesis</TableHead>
                <TableHead className="text-gray-400">Dönem</TableHead>
                <TableHead className="text-gray-400">CN</TableHead>
                <TableHead className="text-gray-400 text-right">Üretim (ton)</TableHead>
                <TableHead className="text-gray-400 text-right">Toplam (tCO2e)</TableHead>
                <TableHead className="text-gray-400 text-right">tCO2e/ton</TableHead>
                <TableHead className="text-gray-400">Ekler</TableHead>
                <TableHead className="text-gray-400">Durum</TableHead>
                <TableHead className="text-gray-400">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((r) => {
                const embedded = r.embeddedTotal ?? 0;
                const total = r.scope1Total + r.scope2Total + embedded;
                const intensity = r.productionTons > 0 ? total / r.productionTons : 0;
                const currentStatus = (r.status || "DRAFT") as EmissionStatus;

                const missingCn =
                  !r.productCnCode || String(r.productCnCode).trim().length === 0;
                const missingProd = !(r.productionTons > 0);
                const incomplete = missingCn || missingProd;
                const incompleteHint = incomplete
                  ? `Eksik veri: ${[
                      missingCn ? "CN kodu" : null,
                      missingProd ? "üretim miktarı" : null,
                    ]
                      .filter(Boolean)
                      .join(" + ")} — AB portalı için zorunludur`
                  : undefined;

                const attachmentCount = (r.entries ?? []).reduce(
                  (s, e) => s + (e.attachments?.length ?? 0),
                  0
                );

                return (
                  <TableRow
                    key={r.id}
                    className={`border-gray-700 hover:bg-[#0F172A] ${
                      incomplete ? "bg-amber-500/[0.06]" : ""
                    }`}
                    title={incompleteHint}
                  >
                    <TableCell className="text-white">
                      <div className="flex items-center gap-2">
                        <span>{r.facility?.name}</span>
                        {incomplete && (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-300">
                      {MONTH_LABELS[r.month - 1]} {r.year}
                    </TableCell>
                    <TableCell>
                      {r.productCnCode ? (
                        <span className="inline-flex items-center rounded-md bg-slate-500/10 border border-slate-500/20 px-2 py-0.5 text-xs font-mono text-slate-300">
                          {r.productCnCode}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-400">
                          <AlertTriangle className="h-3 w-3" /> Eksik
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-gray-300 text-right tabular-nums">
                      {r.productionTons > 0 ? (
                        formatNumber(r.productionTons)
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-400">
                          <AlertTriangle className="h-3 w-3" /> Eksik
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-white font-medium text-right tabular-nums">
                      {formatNumber(total)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {intensity > 0 ? (
                        <span className="text-emerald-400 font-semibold">
                          {formatNumber(intensity, 4)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {attachmentCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-xs text-blue-300">
                          <Paperclip className="h-3 w-3" /> {attachmentCount}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={STATUS_BADGE_CLASSES[currentStatus]}
                      >
                        {STATUS_LABELS[currentStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <EmissionRowActions
                        recordId={r.id}
                        currentStatus={currentStatus}
                        role={role}
                        writable={writable}
                        admin={admin}
                        onChangeStatus={handleStatusChange}
                        onDelete={handleDelete}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
