"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Loader2,
  Factory,
  Package,
  AlertTriangle,
} from "lucide-react";
import { MONTH_LABELS } from "@/lib/labels/months";
import { CN_CODES_BY_SECTOR, CN_SECTOR_LABELS, type CnCodeSector } from "@/lib/cn-codes";
import { formatNumber } from "@/lib/format/number";
import { apiPost, ApiError } from "@/lib/client/api";
import { EmissionEntryRow, type EntryFormRow } from "./EmissionEntryRow";
import type { EmissionsFacility } from "./types";

/**
 * "Yeni Emisyon Kaydı" diyaloğu.
 *
 * Form karmaşık (dinamik entry array + dosya yüklemeleri + canlı hesap)
 * olduğundan RHF yerine yerel state tutuyoruz. RHF'ye geçiş yapmak için
 * `useFieldArray` + watch + setValue gerekli — Faz 6 form sistemi daha
 * basit (statik) form'lar için tasarlandı.
 *
 * Akış:
 *   1. POST /api/emissions  → ana kayıt + entry'ler oluşur
 *   2. response.entries[i].id ile aynı sıradaki dosyaları
 *      POST /api/attachments multipart olarak yollar (Promise.allSettled)
 *   3. Başarılıysa SWR cache invalidate + dialog kapat + toast
 */

const INITIAL_ENTRY: EntryFormRow = {
  category: "NATURAL_GAS",
  quantity: 0,
  unit: "M3",
  emissionFactor: 2.02,
  scope: "SCOPE_1",
  calculatedEmission: 0,
  file: null,
};

interface CreateEmissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  facilities: EmissionsFacility[];
}

export function CreateEmissionDialog({
  open,
  onOpenChange,
  facilities,
}: CreateEmissionDialogProps) {
  const { mutate } = useSWRConfig();
  const router = useRouter();

  // ---------------- form state ----------------
  const [facilityId, setFacilityId] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(1);
  const [productionTons, setProductionTons] = useState<number>(0);
  const [cnSector, setCnSector] = useState<CnCodeSector>("STEEL");
  const [productCnCode, setProductCnCode] = useState<string>("");
  const [entries, setEntries] = useState<EntryFormRow[]>([{ ...INITIAL_ENTRY }]);
  const [saving, setSaving] = useState(false);

  // ---------------- türetilmiş değerler ----------------
  const scope1Total = entries
    .filter((e) => e.scope === "SCOPE_1")
    .reduce((s, e) => s + e.calculatedEmission, 0);
  const scope2Total = entries
    .filter((e) => e.scope === "SCOPE_2")
    .reduce((s, e) => s + e.calculatedEmission, 0);
  const embeddedTotal = entries
    .filter((e) => e.scope === "SCOPE_3_EMBEDDED")
    .reduce((s, e) => s + e.calculatedEmission, 0);

  // ---------------- entry mutators ----------------
  const addEntry = () =>
    setEntries((prev) => [...prev, { ...INITIAL_ENTRY }]);

  const updateEntry = (index: number, patch: Partial<EntryFormRow>) =>
    setEntries((prev) =>
      prev.map((e, i) => (i === index ? { ...e, ...patch } : e))
    );

  const removeEntry = (index: number) =>
    setEntries((prev) => prev.filter((_, i) => i !== index));

  const setEntryFile = (index: number, file: File | null) =>
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, file } : e)));

  // ---------------- form sıfırlama ----------------
  const resetForm = () => {
    setFacilityId("");
    setYear(new Date().getFullYear());
    setMonth(1);
    setProductionTons(0);
    setCnSector("STEEL");
    setProductCnCode("");
    setEntries([{ ...INITIAL_ENTRY }]);
  };

  // ---------------- doğrulama ----------------
  const missing: string[] = [];
  if (!facilityId) missing.push("Tesis");
  if (!(productionTons > 0)) missing.push("Üretim miktarı (>0)");
  if (!productCnCode || !productCnCode.trim()) missing.push("CN kodu");
  if (entries.some((e) => !(e.quantity > 0))) missing.push("Tüm satırlarda miktar (>0)");
  const canSubmit = missing.length === 0 && !saving;

  // ---------------- submit ----------------
  const handleSave = async () => {
    // Demir-Çelik için CN regex kontrolü
    if (cnSector === "STEEL") {
      const cn = productCnCode.trim();
      if (!/^\d{4}$|^\d{8}$/.test(cn)) {
        toast.error(
          "Demir-Çelik sektörü için geçerli bir CN kodu girin (4 ya da 8 haneli, örn: 7208 veya 72081000)."
        );
        return;
      }
    }
    // Scope 2 elektrik kayıtlarında denetlenebilirlik için fatura/belge zorunlu.
    const electricityWithoutDoc = entries.some(
      (e) => e.category === "ELECTRICITY" && e.scope === "SCOPE_2" && !e.file
    );
    if (electricityWithoutDoc) {
      toast.error(
        "Scope 2 (Elektrik) kayıtları için fatura/belge yüklemesi zorunludur."
      );
      return;
    }

    setSaving(true);
    try {
      // Strip files from JSON payload (file alanı multipart upload için ayrılır)
      const entriesForApi = entries.map((e) => ({
        category: e.category,
        quantity: e.quantity,
        unit: e.unit,
        emissionFactor: e.emissionFactor,
        scope: e.scope,
        calculatedEmission: e.calculatedEmission,
      }));

      const created = await apiPost<{ entries: Array<{ id: string }> }>(
        "/api/emissions",
        {
          facilityId,
          year,
          month,
          productionTons,
          productCnCode: productCnCode || null,
          entries: entriesForApi,
        }
      );

      // Belgeleri sırayla yükle — server entry'leri aynı sırayla döner.
      const savedEntries = created.entries ?? [];
      const uploads = entries
        .map((entry, idx) => ({ file: entry.file, entryId: savedEntries[idx]?.id }))
        .filter((x): x is { file: File; entryId: string } =>
          Boolean(x.file && x.entryId)
        );

      if (uploads.length > 0) {
        // Dosya yüklemeleri multipart/form-data olduğu için raw fetch ile.
        // ApiError'ı yakalamak yerine sadece başarısız sayısını rapor ediyoruz.
        const uploadResults = await Promise.allSettled(
          uploads.map(async ({ file, entryId }) => {
            const fd = new FormData();
            fd.append("file", file);
            fd.append("entryId", entryId);
            const r = await fetch("/api/attachments", { method: "POST", body: fd });
            const j = (await r.json()) as { success: boolean; error?: string };
            if (!j.success) throw new Error(j.error || "Yükleme başarısız");
            return j;
          })
        );
        const failed = uploadResults.filter((r) => r.status === "rejected").length;
        if (failed > 0) {
          toast.warning(
            `${uploads.length - failed} belge yüklendi, ${failed} belge yüklenemedi`
          );
        } else {
          toast.success(`Kayıt oluşturuldu, ${uploads.length} belge eklendi`);
        }
      } else {
        toast.success("Emisyon kaydı başarıyla oluşturuldu");
      }

      // SWR cache: emisyon listesi (filtre varyantları) + tesisler.
      await Promise.all([
        mutate((k) => typeof k === "string" && k.startsWith("/api/emissions")),
        mutate("/api/facilities"),
      ]);
      router.refresh();

      onOpenChange(false);
      resetForm();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Beklenmeyen hata");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1E293B] border-gray-700 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Yeni Emisyon Kaydı</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* --- Tesis / dönem --- */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label>Tesis</Label>
              <select
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value)}
                className="w-full h-10 rounded-md border border-gray-600 bg-[#0F172A] text-white px-3"
              >
                <option value="">Tesis seçin</option>
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Yıl</Label>
              <Input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="bg-[#0F172A] border-gray-600 text-white"
              />
            </div>
            <div>
              <Label>Ay</Label>
              <select
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value))}
                className="w-full h-10 rounded-md border border-gray-600 bg-[#0F172A] text-white px-3"
              >
                {MONTH_LABELS.map((label, i) => (
                  <option key={i} value={i + 1}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* --- Üretim & CN --- */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
            <div>
              <Label className="flex items-center gap-1">
                <Package className="h-3.5 w-3.5 text-emerald-400" />
                Üretim Miktarı (ton)
                <span className="text-red-400" aria-label="zorunlu">*</span>
              </Label>
              <Input
                type="number"
                value={productionTons || ""}
                onChange={(e) => setProductionTons(parseFloat(e.target.value) || 0)}
                required
                aria-required="true"
                className={`bg-[#0F172A] text-white ${
                  productionTons > 0
                    ? "border-gray-600"
                    : "border-red-500/50 focus:border-red-500"
                }`}
                placeholder="örn. 1500 (zorunlu)"
                min={0}
                step={0.01}
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Bu dönemde üretilen ürün tonajı (ton) — CBAM için zorunlu
              </p>
            </div>
            <div>
              <Label className="flex items-center gap-1.5">
                <Factory className="h-3.5 w-3.5 text-emerald-400" /> Sektör
              </Label>
              <select
                value={cnSector}
                onChange={(e) => {
                  setCnSector(e.target.value as CnCodeSector);
                  setProductCnCode("");
                }}
                className="w-full h-10 rounded-md border border-gray-600 bg-[#0F172A] text-white px-3"
              >
                {(Object.keys(CN_SECTOR_LABELS) as CnCodeSector[]).map((s) => (
                  <option key={s} value={s}>
                    {CN_SECTOR_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="flex items-center gap-1">
                CN Kodu (GTİP)
                <span className="text-red-400" aria-label="zorunlu">*</span>
              </Label>
              <select
                value={productCnCode}
                onChange={(e) => setProductCnCode(e.target.value)}
                required
                aria-required="true"
                className={`w-full h-10 rounded-md border bg-[#0F172A] text-white px-3 ${
                  productCnCode
                    ? "border-gray-600"
                    : "border-red-500/50 focus:border-red-500"
                }`}
              >
                <option value="">CN kodu seçin (zorunlu)</option>
                {CN_CODES_BY_SECTOR[cnSector].map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              {cnSector === "STEEL" &&
                productCnCode &&
                !/^\d{4}$|^\d{8}$/.test(productCnCode) && (
                  <p className="mt-1 text-[11px] text-red-400">
                    Demir-Çelik için CN kodu 4 ya da 8 haneli sayı olmalı (örn: 7208 veya 72081000).
                  </p>
                )}
              {productionTons > 0 && scope1Total + scope2Total > 0 && (
                <p className="mt-1 text-[11px] text-emerald-400">
                  Yoğunluk:{" "}
                  {formatNumber(
                    (scope1Total + scope2Total) / productionTons,
                    4
                  )}{" "}
                  tCO2e/ton
                </p>
              )}
            </div>
          </div>

          {/* --- Entries --- */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-lg">Emisyon Girdileri</Label>
              <Button
                onClick={addEntry}
                variant="outline"
                size="sm"
                className="border-gray-600 text-gray-300 hover:text-white"
              >
                <Plus className="mr-1 h-3 w-3" /> Satır Ekle
              </Button>
            </div>

            <div className="rounded-lg border border-gray-700 overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr className="bg-[#0F172A] text-gray-400 text-xs">
                    <th className="px-3 py-2 text-left">Kaynak</th>
                    <th className="px-3 py-2 text-left">Miktar</th>
                    <th className="px-3 py-2 text-left">Birim</th>
                    <th className="px-3 py-2 text-left">Faktör</th>
                    <th className="px-3 py-2 text-left">Kapsam</th>
                    <th className="px-3 py-2 text-right">Miktar (tCO2e)</th>
                    <th className="px-3 py-2 text-left">Belge</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, i) => (
                    <EmissionEntryRow
                      key={i}
                      entry={entry}
                      removable={entries.length > 1}
                      onUpdate={(patch) => updateEntry(i, patch)}
                      onRemove={() => removeEntry(i)}
                      onFileChange={(file) => setEntryFile(i, file)}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Toplam özetleri */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-[#0F172A] rounded-lg">
              <div>
                <p className="text-gray-400 text-xs">Kapsam 1 (Yakıt)</p>
                <p className="text-emerald-400 font-bold">
                  {formatNumber(scope1Total)}{" "}
                  <span className="text-xs font-normal">tCO2e</span>
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Kapsam 2 (Enerji)</p>
                <p className="text-blue-400 font-bold">
                  {formatNumber(scope2Total)}{" "}
                  <span className="text-xs font-normal">tCO2e</span>
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Kapsam 3 (Gömülü)</p>
                <p className="text-amber-400 font-bold">
                  {formatNumber(embeddedTotal)}{" "}
                  <span className="text-xs font-normal">tCO2e</span>
                </p>
              </div>
              <div className="border-l border-gray-700 pl-3">
                <p className="text-gray-400 text-xs">Genel Toplam</p>
                <p className="text-white font-bold">
                  {formatNumber(scope1Total + scope2Total + embeddedTotal)}{" "}
                  <span className="text-xs font-normal">tCO2e</span>
                </p>
              </div>
            </div>
          </div>

          {/* --- Submit + missing-fields banner --- */}
          {missing.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-200">
                  Zorunlu alanları tamamlayın:
                </p>
                <p className="mt-0.5">{missing.join(" · ")}</p>
              </div>
            </div>
          )}
          <Button
            onClick={handleSave}
            disabled={!canSubmit}
            title={
              missing.length > 0 ? `Eksik: ${missing.join(", ")}` : undefined
            }
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Kaydediliyor...
              </>
            ) : (
              "Kaydet"
            )}
          </Button>
          <p className="text-xs text-slate-500 text-center">
            İpucu: Doğalgaz/elektrik faturanızı PDF veya görsel olarak ilgili
            satıra ekleyebilirsiniz.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
