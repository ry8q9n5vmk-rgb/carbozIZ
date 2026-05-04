"use client";

import { useApi } from "@/lib/client/use-api";
import { ChevronDown, ChevronUp, ExternalLink, FileText, Image as ImageIcon, Loader2, Paperclip } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/labels/categories";
import { MONTH_LABELS } from "@/lib/labels/months";
import { formatBytes } from "@/lib/format/bytes";
import type { CbamReportAttachment } from "./types";

/**
 * Kartın altındaki "Ekler" expandable bölümü.
 *
 * Tıklandığında SWR ile `/api/cbam/:id/attachments` sorgusu açılır; expandable
 * kapatıldığında istek iptal edilmez ama sonraki açılışta cache'ten gelir
 * (SWR varsayılan davranışı).
 */
export function CbamReportAttachmentsList({
  reportId,
  expanded,
  onToggle,
}: {
  reportId: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  // `expanded` false ise SWR fetch tetiklenmesin → conditional key.
  const { data: attachments, isLoading } = useApi<CbamReportAttachment[]>(
    expanded ? `/api/cbam/${reportId}/attachments` : null
  );

  const count = attachments?.length;

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className="mt-2 flex w-full items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-sm text-slate-300 hover:bg-white/[0.04] hover:border-white/10 transition-colors"
      >
        <span className="flex items-center gap-2">
          <Paperclip className="h-3.5 w-3.5 text-blue-400" />
          Ekler
          {count != null && (
            <span className="rounded-md bg-blue-500/10 border border-blue-500/20 px-1.5 text-xs text-blue-300">
              {count}
            </span>
          )}
        </span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-slate-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-500" />
        )}
      </button>

      {expanded && (
        <div className="rounded-lg border border-white/[0.06] bg-[#0F172A] p-3">
          {isLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-3 w-3 animate-spin" /> Yükleniyor...
            </div>
          ) : !attachments || attachments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-2">
              Bu döneme ait yüklenmiş belge bulunmuyor.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-64 overflow-y-auto">
              {attachments.map((att) => {
                const isImage = att.fileType.startsWith("image/");
                const ent = att.emissionEntry;
                return (
                  <li
                    key={att.id}
                    className="flex items-center gap-2.5 rounded-md border border-white/[0.04] bg-white/[0.02] p-2 hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/[0.04]">
                      {isImage ? (
                        <ImageIcon className="h-4 w-4 text-blue-400" />
                      ) : (
                        <FileText className="h-4 w-4 text-emerald-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-medium text-white truncate"
                        title={att.fileName}
                      >
                        {att.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {CATEGORY_LABELS[ent.category] ?? ent.category} ·{" "}
                        {ent.emissionRecord.facility.name} ·{" "}
                        {MONTH_LABELS[ent.emissionRecord.month - 1]}{" "}
                        {ent.emissionRecord.year} ·{" "}
                        {formatBytes(att.fileSize)}
                      </p>
                    </div>
                    <a
                      href={`/api/attachments/${att.id}/download`}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                      aria-label="Belgeyi aç"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Aç
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
