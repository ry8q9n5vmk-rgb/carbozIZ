"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";
import FileDropzone from "@/components/import/FileDropzone";

/**
 * Wizard 1. adım — CSV/Excel dosyası seçimi + "Dosyayı Tara" butonu.
 * Dosya parent'ta tutulur (orchestrator); bu component sadece UI + dropzone bağlar.
 */
export function Step1Upload({
  file,
  onFileChange,
  onContinue,
  busy,
}: {
  file: File | null;
  onFileChange: (file: File | null) => void;
  onContinue: () => void;
  busy: boolean;
}) {
  return (
    <div className="space-y-4">
      <FileDropzone onFile={onFileChange} busy={busy} />

      <div className="rounded-lg border border-sky-500/20 bg-sky-500/[0.04] p-3 text-[12px] text-sky-200 leading-relaxed">
        <strong className="text-sky-300">İpucu:</strong> ilk satır kolon başlığı
        olmalı (ör. <code>Tarih</code>, <code>Tesis Adı</code>,{" "}
        <code>Kategori</code>, <code>Miktar</code>, <code>Birim</code>,{" "}
        <code>Emisyon Faktörü</code>). Başlıkları tanırsak sonraki adımda
        otomatik eşleştirme sunarız.
      </div>

      <div className="flex justify-end">
        <Button
          onClick={onContinue}
          disabled={!file || busy}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          {busy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Ayrıştırılıyor…
            </>
          ) : (
            <>
              Dosyayı Tara <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
