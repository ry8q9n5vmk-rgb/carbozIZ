"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CheckCircle2, ShieldAlert, X } from "lucide-react";
import type { CommitData } from "./types";

/**
 * Wizard 3. adım — başarı/başarısız özeti + (varsa) ilk 200 hata satırı +
 * "Yeni dosya yükle" / "Emisyon kayıtlarına git" aksiyonları.
 */
export function Step3Result({
  commit,
  onReset,
}: {
  commit: CommitData;
  onReset: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          tone="success"
          label="Başarılı"
          value={commit.imported}
          description="satır içe aktarıldı"
        />
        <SummaryCard
          tone="error"
          label="Başarısız"
          value={commit.failed}
          description="satır atlandı"
        />
        <SummaryCard
          tone="neutral"
          label="Toplam"
          value={commit.totalRows}
          description="dosyada satır"
        />
      </div>

      {commit.errors.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-amber-500/20">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h4 className="text-sm font-semibold text-amber-200">
              {commit.errors.length} satır hatası
            </h4>
            <span className="ml-auto text-[11px] text-slate-500">
              İlk 200 hata gösterilir
            </span>
          </div>
          <div className="overflow-x-auto max-h-[280px]">
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-gray-400 w-20">Satır</TableHead>
                  <TableHead className="text-gray-400 w-48">Alan</TableHead>
                  <TableHead className="text-gray-400">Hata</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {commit.errors.map((e, i) => (
                  <TableRow
                    key={i}
                    className="border-white/5 hover:bg-white/[0.02]"
                  >
                    <TableCell className="text-emerald-300 text-xs">
                      {e.row}
                    </TableCell>
                    <TableCell className="text-slate-400 text-xs font-mono">
                      {e.field || "—"}
                    </TableCell>
                    <TableCell className="text-slate-300 text-xs">
                      {e.message}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <div className="flex justify-between gap-2 flex-wrap">
        <Button
          variant="ghost"
          onClick={onReset}
          className="text-slate-400 hover:text-white"
        >
          Yeni Dosya Yükle
        </Button>
        {commit.recordIds.length > 0 && (
          <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
            <a href="/dashboard/emissions">Emisyon Kayıtlarına Git</a>
          </Button>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// İçeride bir kez kullanılan summary card alt component'i.
// ----------------------------------------------------------------------------

function SummaryCard({
  tone,
  label,
  value,
  description,
}: {
  tone: "success" | "error" | "neutral";
  label: string;
  value: number;
  description: string;
}) {
  const styles = {
    success: {
      border: "border-emerald-500/30",
      bg: "bg-emerald-500/[0.06]",
      text: "text-emerald-300",
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    error: {
      border: "border-red-500/30",
      bg: "bg-red-500/[0.06]",
      text: "text-red-300",
      icon: <X className="h-5 w-5" />,
    },
    neutral: {
      border: "border-white/10",
      bg: "bg-[#0F172A]",
      text: "text-slate-300",
      icon: null,
    },
  }[tone];

  return (
    <div className={`rounded-xl border ${styles.border} ${styles.bg} p-4`}>
      <div className={`flex items-center gap-2 ${styles.text}`}>
        {styles.icon}
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-1 text-3xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-400">{description}</p>
    </div>
  );
}
