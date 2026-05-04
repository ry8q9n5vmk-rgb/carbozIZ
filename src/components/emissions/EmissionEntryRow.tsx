"use client";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X, Paperclip, FileText, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import {
  EMISSION_FACTORS,
  UNIT_LABELS,
  CATEGORY_OPTIONS,
  GROUP_LABELS,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format/number";

/**
 * "Yeni Emisyon Kaydı" diyaloğunda tek bir entry satırı.
 *
 * Sorumluluklar:
 *   • Kategori → birim/faktör/scope otomatik güncellenir
 *   • Miktar değişince calculatedEmission yeniden hesaplanır
 *   • Scope 3 satırlarında faktör inline düzenlenebilir (tedarikçi-özgü)
 *   • Belge yükleme: 10MB + tip kontrolü, geçerli dosyayı `onFileChange` ile bildirir
 *
 * State container değil — saf controlled component. `entry` ve callback'ler
 * caller'dan (CreateEmissionDialog) gelir.
 */

export interface EntryFormRow {
  category: string;
  quantity: number;
  unit: string;
  emissionFactor: number;
  scope: string;
  calculatedEmission: number;
  file?: File | null;
}

const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export function EmissionEntryRow({
  entry,
  removable,
  onUpdate,
  onRemove,
  onFileChange,
}: {
  entry: EntryFormRow;
  /** entries.length > 1 ise sil butonu görünsün. */
  removable: boolean;
  onUpdate: (patch: Partial<EntryFormRow>) => void;
  onRemove: () => void;
  onFileChange: (file: File | null) => void;
}) {
  const handleCategory = (value: string) => {
    const factorInfo = EMISSION_FACTORS[value];
    if (!factorInfo) return;
    onUpdate({
      category: value,
      unit: factorInfo.unit,
      emissionFactor: factorInfo.factor,
      scope: factorInfo.scope,
      calculatedEmission: computeEmission(
        entry.quantity,
        factorInfo.factor,
        factorInfo.scope
      ),
    });
  };

  const handleQuantity = (raw: string) => {
    const qty = parseFloat(raw) || 0;
    onUpdate({
      quantity: qty,
      calculatedEmission: computeEmission(qty, entry.emissionFactor, entry.scope),
    });
  };

  const handleFactor = (raw: string) => {
    // Scope 3 satırlarında tedarikçi-özgü faktör elle girilebilir.
    const f = parseFloat(raw) || 0;
    onUpdate({
      emissionFactor: f,
      calculatedEmission: computeEmission(entry.quantity, f, entry.scope),
    });
  };

  const handleFileSelect = (file: File | null) => {
    if (file && file.size > MAX_FILE_SIZE) {
      toast.error("Dosya 10MB'tan büyük olamaz");
      return;
    }
    if (file && !ALLOWED_FILE_TYPES.includes(file.type)) {
      toast.error("Sadece PDF veya görsel yükleyebilirsiniz");
      return;
    }
    onFileChange(file);
  };

  return (
    <tr className="border-t border-gray-700">
      <td className="px-3 py-2">
        <select
          value={entry.category}
          onChange={(e) => handleCategory(e.target.value)}
          className="w-full bg-[#0F172A] border border-gray-600 rounded px-2 py-1 text-sm text-white"
        >
          {Object.keys(GROUP_LABELS).map((g) => {
            const opts = CATEGORY_OPTIONS.filter((o) => o.group === g);
            if (opts.length === 0) return null;
            return (
              <optgroup key={g} label={GROUP_LABELS[g]}>
                {opts.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </td>
      <td className="px-3 py-2">
        <Input
          type="number"
          value={entry.quantity || ""}
          onChange={(e) => handleQuantity(e.target.value)}
          className="bg-transparent border-gray-600 text-white h-8"
          placeholder="0"
        />
      </td>
      <td className="px-3 py-2 text-gray-400 text-sm">{UNIT_LABELS[entry.unit]}</td>
      <td className="px-3 py-2">
        {entry.scope === "SCOPE_3_EMBEDDED" ? (
          <Input
            type="number"
            step="0.01"
            value={entry.emissionFactor || ""}
            onChange={(e) => handleFactor(e.target.value)}
            className="bg-transparent border-gray-600 text-white h-8 w-20 text-sm"
            placeholder="tCO2e/t"
            title="Tedarikçinin bildirdiği gömülü emisyon faktörü (tCO2e/ton)"
          />
        ) : (
          <span className="text-gray-400 text-sm">{entry.emissionFactor}</span>
        )}
      </td>
      <td className="px-3 py-2">
        <Badge className={scopeBadgeClass(entry.scope)}>
          {scopeLabel(entry.scope)}
        </Badge>
      </td>
      <td className="px-3 py-2 text-white font-medium text-right tabular-nums">
        {formatNumber(entry.calculatedEmission)}
      </td>
      <td className="px-3 py-2">
        {entry.file ? (
          <div className="flex items-center gap-1.5 max-w-[180px]">
            {entry.file.type.startsWith("image/") ? (
              <ImageIcon className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            )}
            <span
              className="text-xs text-slate-300 truncate"
              title={entry.file.name}
            >
              {entry.file.name}
            </span>
            <button
              type="button"
              onClick={() => onFileChange(null)}
              className="text-slate-500 hover:text-red-400 shrink-0"
              aria-label="Belgeyi kaldır"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-slate-400 hover:text-emerald-400 transition-colors px-2 py-1 rounded border border-dashed border-gray-600 hover:border-emerald-500/50">
            <Paperclip className="h-3 w-3" />
            Belge Yükle
            <input
              type="file"
              accept="application/pdf,image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </td>
      <td className="px-3 py-2">
        {removable && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="h-6 w-6 text-gray-400 hover:text-red-400"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </td>
    </tr>
  );
}

// --- Yardımcılar -----------------------------------------------------------

/** Scope-aware emisyon hesabı; Scope 3 embedded'da /1000 yapılmaz. */
export function computeEmission(qty: number, factor: number, scope: string): number {
  return scope === "SCOPE_3_EMBEDDED" ? qty * factor : (qty * factor) / 1000;
}

function scopeBadgeClass(scope: string): string {
  if (scope === "SCOPE_1") return "bg-emerald-500/20 text-emerald-400";
  if (scope === "SCOPE_2") return "bg-blue-500/20 text-blue-400";
  return "bg-amber-500/20 text-amber-400";
}

function scopeLabel(scope: string): string {
  if (scope === "SCOPE_1") return "Kapsam 1";
  if (scope === "SCOPE_2") return "Kapsam 2";
  return "Kapsam 3 Gömülü";
}
