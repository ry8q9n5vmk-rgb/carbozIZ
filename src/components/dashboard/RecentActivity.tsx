"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/format/number";
import { formatEmissionSource } from "@/lib/emission-source";
import { FileText, Clock } from "lucide-react";
import { type EmissionStatus } from "@/lib/permissions";
import { MONTH_LABELS } from "@/lib/labels/months";
import { STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/lib/labels/status";

interface RecentRecord {
  id: string;
  facilityName: string;
  year: number;
  month: number;
  totalEmission: number;
  status: string;
  updatedAt: string;
  /** Dominant emisyon scope'u: "Scope 1" | "Scope 2" | "Scope 3" | "—" */
  primaryScope?: string;
  /** Dominant kategori: "Elektrik" | "Doğalgaz" | "Hammadde" vs. */
  primaryCategory?: string;
}

// Kapsam bazlı renk/ton — Pie chart ve Bar chart paletiyle birebir uyumlu.
function scopePillClasses(scope: string | undefined): string {
  if (scope === "Kapsam 1") {
    return "bg-emerald-500/10 text-emerald-300 border-emerald-500/20";
  }
  if (scope === "Kapsam 2") {
    return "bg-blue-500/10 text-blue-300 border-blue-500/20";
  }
  if (scope === "Kapsam 3") {
    return "bg-amber-500/10 text-amber-300 border-amber-500/20";
  }
  return "bg-white/[0.04] text-slate-400 border-white/10";
}

interface RecentActivityProps {
  records: RecentRecord[];
}

export default function RecentActivity({ records }: RecentActivityProps) {
  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate);
    return date.toLocaleDateString("tr-TR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getStatusBadge = (status: string) => {
    const s = (status as EmissionStatus) in STATUS_LABELS ? (status as EmissionStatus) : "DRAFT";
    return (
      <Badge variant="outline" className={`${STATUS_BADGE_CLASSES[s]} text-xs`}>
        {STATUS_LABELS[s]}
      </Badge>
    );
  };

  return (
    <Card className="relative overflow-hidden border-white/[0.06] bg-gradient-to-br from-slate-900/80 to-slate-900/40 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">
            Son Aktiviteler
          </CardTitle>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Güncel Kayıtlar
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!records || records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.06] mb-3">
              <FileText className="h-6 w-6 text-slate-400 opacity-60" />
            </div>
            <p className="text-sm font-medium text-slate-200">
              Henüz emisyon kaydı yok
            </p>
            <p className="mt-1 text-xs text-muted-foreground max-w-[320px]">
              Bu dönem için emisyon verisi bulunmuyor. Yeni kayıt ekleyerek başlayın.
            </p>
          </div>
        ) : (
          <div className="space-y-2 stagger-children">
            {records.map((record) => {
              // Defansif: props'ta ham enum gelirse bile formatla — UI asla
              // "SCOPE_3_EMBEDDED - RAW_STEEL_BILLET" gibi ham metin göstermez.
              const src = formatEmissionSource(
                record.primaryScope ?? "",
                record.primaryCategory ?? ""
              );
              const hasSource = src.scope !== "—";
              return (
              <div
                key={record.id}
                className="group flex items-center justify-between rounded-xl border border-white/[0.04] bg-white/[0.01] px-4 py-3.5 transition-all duration-200 hover:bg-white/[0.03] hover:border-white/[0.08]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] ring-1 ring-white/[0.06] transition-all duration-200 group-hover:bg-white/[0.06]">
                    <FileText className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">
                        {record.facilityName}
                      </p>
                      {hasSource && (
                        <span
                          className={`inline-flex items-center rounded-md border px-1.5 py-[1px] text-[10px] font-medium leading-4 whitespace-nowrap ${scopePillClasses(
                            src.scope
                          )}`}
                          title={`Baskın emisyon kaynağı: ${src.label}${
                            src.hint ? ` · ${src.hint}` : ""
                          }`}
                        >
                          {src.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {MONTH_LABELS[record.month - 1]} {record.year}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums">
                      {formatNumber(record.totalEmission)} <span className="text-xs font-normal text-muted-foreground">tonCO2e</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(record.updatedAt)}
                    </p>
                  </div>
                  {getStatusBadge(record.status)}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
