"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { FIELD_LABELS, type FacilityMatch, type PreviewData } from "./types";
import { FacilityMatchWarning } from "./FacilityMatchWarning";

/**
 * Wizard 2. adım — kolon eşleştirme + örnek satır önizleme + zorunlu alan
 * doğrulama. Mapping state caller'da tutulur (parent), bu component sadece
 * UI sağlar ve `onMappingChange` ile değişiklikleri bildirir.
 */
export function Step2Mapping({
  preview,
  mapping,
  onMappingChange,
  onBack,
  onCommit,
  busy,
}: {
  preview: PreviewData;
  mapping: Record<string, string>;
  onMappingChange: (next: Record<string, string>) => void;
  onBack: () => void;
  onCommit: () => void;
  busy: boolean;
}) {
  // Tesis adı kolonu seçilmişse → o kolondaki adları DB ile eşle.
  const facilityWarning: FacilityMatch | null = useMemo(() => {
    if (!preview.facilityMatch) return null;
    const col = mapping.facilityName;
    if (!col) {
      return {
        unmatched: [],
        matched: [],
        available: preview.facilityMatch.available,
      };
    }
    const fileNames = Array.from(
      new Set(
        preview.sampleRows
          .map((r) => String(r[col] ?? "").trim())
          .filter(Boolean)
      )
    );
    const dbNameSet = new Set(
      preview.facilityMatch.available.map((f) => f.name.trim().toLowerCase())
    );
    return {
      matched: fileNames.filter((n) => dbNameSet.has(n.toLowerCase())),
      unmatched: fileNames.filter((n) => !dbNameSet.has(n.toLowerCase())),
      available: preview.facilityMatch.available,
    };
  }, [mapping.facilityName, preview]);

  // Zorunlu alan kontrolü → submit butonunu disable etmek için.
  const missingRequired = useMemo(() => {
    const missing = Object.entries(FIELD_LABELS)
      .filter(([, v]) => v.required)
      .filter(([k]) => !mapping[k])
      .map(([k]) => FIELD_LABELS[k].label);
    const missingFacility = !mapping.facilityId && !mapping.facilityName;
    const missingPeriod = !mapping.date && !(mapping.year && mapping.month);
    return {
      fields: missing,
      missingFacility,
      missingPeriod,
      hasAny: missing.length > 0 || missingFacility || missingPeriod,
    };
  }, [mapping]);

  const updateField = (field: string, header: string) => {
    onMappingChange({ ...mapping, [field]: header });
  };

  return (
    <div className="space-y-5">
      {/* Dosya özeti */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] p-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="text-sm">
            <p className="text-white font-semibold">{preview.fileName}</p>
            <p className="text-xs text-slate-400">
              Sayfa: <span className="text-slate-300">{preview.sheetName}</span>{" "}
              · {preview.rowCount} satır · {preview.headers.length} kolon
            </p>
          </div>
          <Badge
            variant="outline"
            className="bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
          >
            {Object.keys(preview.suggestedMapping).length} kolon otomatik eşleşti
          </Badge>
        </div>
      </div>

      <FacilityMatchWarning match={facilityWarning} />

      {/* Mapping form */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5">
        <h3 className="text-white font-semibold mb-1">Kolon Eşleştirme</h3>
        <p className="text-xs text-slate-400 mb-4">
          CSV başlıklarınızı CarbonIZ alanlarıyla eşleştirin. Zorunlu alanlar{" "}
          <span className="text-red-400">*</span> ile işaretlidir.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(FIELD_LABELS).map(([field, meta]) => (
            <div key={field}>
              <label className="text-[11px] uppercase tracking-wide text-slate-400 flex items-center gap-1">
                {meta.label}
                {meta.required && <span className="text-red-400">*</span>}
              </label>
              <select
                value={mapping[field] || ""}
                onChange={(e) => updateField(field, e.target.value)}
                className="mt-1 w-full h-9 rounded-md border border-gray-600 bg-[#1E293B] text-white text-sm px-2"
              >
                <option value="">— eşleştirilmedi —</option>
                {preview.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              {meta.hint && (
                <p className="mt-0.5 text-[10px] text-slate-500">{meta.hint}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Örnek satırlar */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] overflow-hidden">
        <div className="p-3 border-b border-white/5 text-xs text-slate-400">
          İlk {preview.sampleRows.length} satır önizleme
        </div>
        <div className="overflow-x-auto max-h-[260px]">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                {preview.headers.map((h) => (
                  <TableHead
                    key={h}
                    className="text-gray-400 text-[11px] whitespace-nowrap"
                  >
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.sampleRows.map((row, i) => (
                <TableRow
                  key={i}
                  className="border-white/5 hover:bg-white/[0.02]"
                >
                  {preview.headers.map((h) => (
                    <TableCell
                      key={h}
                      className="text-xs text-slate-300 whitespace-nowrap"
                    >
                      {row[h] == null ? (
                        <span className="text-slate-600">—</span>
                      ) : (
                        String(row[h])
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {missingRequired.hasAny && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/[0.05] px-3 py-2 text-xs text-red-200 flex items-start gap-2">
          <AlertTriangle className="h-3.5 w-3.5 text-red-400 mt-0.5 shrink-0" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              İçe aktarma için eksik eşleştirmeler var:
            </p>
            <ul className="list-disc pl-4 text-red-300/90">
              {missingRequired.fields.length > 0 && (
                <li>
                  Zorunlu alanlar:{" "}
                  <span className="text-red-200">
                    {missingRequired.fields.join(", ")}
                  </span>
                </li>
              )}
              {missingRequired.missingFacility && (
                <li>Tesis ID veya Tesis Adı kolonlarından en az biri seçilmeli</li>
              )}
              {missingRequired.missingPeriod && (
                <li>Tarih veya Yıl + Ay kolonları seçilmeli</li>
              )}
            </ul>
          </div>
        </div>
      )}

      <div className="flex justify-between">
        <Button
          variant="ghost"
          onClick={onBack}
          className="text-slate-400 hover:text-white"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Geri
        </Button>
        <Button
          onClick={onCommit}
          disabled={busy || missingRequired.hasAny}
          title={
            missingRequired.hasAny
              ? [
                  missingRequired.fields.length > 0
                    ? `Zorunlu alanlar eşleştirilmedi: ${missingRequired.fields.join(", ")}`
                    : null,
                  missingRequired.missingFacility
                    ? "Tesis ID veya Tesis Adı kolonlarından en az biri eşleştirilmeli"
                    : null,
                  missingRequired.missingPeriod
                    ? "Tarih veya Yıl+Ay kolonları eşleştirilmeli"
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : undefined
          }
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> İçe aktarılıyor…
            </>
          ) : (
            <>
              <UploadCloud className="mr-2 h-4 w-4" /> {preview.rowCount} Satırı
              İçe Aktar
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
