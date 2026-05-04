"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { FIELD_LABELS } from "./types";
import type { CommitData, PreviewData, WizardStep } from "./types";
import { StepIndicator } from "./StepIndicator";
import { Step1Upload } from "./Step1Upload";
import { Step2Mapping } from "./Step2Mapping";
import { Step3Result } from "./Step3Result";

/**
 * Excel/CSV import wizard'ının orchestrator'ı.
 *
 * Adımlar arası state burada tutulur, her adım kendi UI'ını ayrı bir component
 * olarak render eder. Endpoint multipart/form-data ile çalıştığı için ham
 * `fetch` kullanılır (SWR gerekmiyor, tek-seferlik mutation).
 *
 * Akış:
 *   Step 1: dosya seç → POST /api/v1/import/emissions (mode=preview)
 *   Step 2: mapping (otomatik öneri) → POST /api/v1/import/emissions (mode=commit)
 *   Step 3: özet + hata listesi → "Yeni Dosya Yükle" reset
 *
 * Başarılı commit sonrası SWR cache'inde emisyon ve facility key'lerini
 * invalidate ediyoruz → dashboard / emisyon listesi anında güncel kalır.
 */
export default function ImportWizard() {
  const router = useRouter();
  const { mutate } = useSWRConfig();

  const [step, setStep] = useState<WizardStep>(1);
  const [file, setFile] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [commit, setCommit] = useState<CommitData | null>(null);

  const reset = () => {
    setStep(1);
    setFile(null);
    setPreview(null);
    setMapping({});
    setCommit(null);
  };

  // Step 1 → Step 2
  const runPreview = async () => {
    if (!file) return;
    setPreviewing(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "preview");
      const res = await fetch("/api/v1/import/emissions", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Dosya okunamadı");
        return;
      }
      setPreview(data.data);
      setMapping(data.data.suggestedMapping || {});
      setStep(2);
    } finally {
      setPreviewing(false);
    }
  };

  // Step 2 → Step 3
  const runCommit = async () => {
    if (!file) return;

    // Client-side minimum gereksinim kontrolü (Step2Mapping'in submit
    // butonunu disable etse de defansif olarak bir kez daha bakıyoruz).
    const missing = Object.entries(FIELD_LABELS)
      .filter(([, v]) => v.required)
      .filter(([k]) => !mapping[k]);
    if (missing.length > 0) {
      toast.error(
        "Zorunlu alanları eşleştirin: " +
          missing.map(([k]) => FIELD_LABELS[k].label).join(", ")
      );
      return;
    }
    if (!mapping.facilityId && !mapping.facilityName) {
      toast.error("Tesis ID veya Tesis Adı kolonlarından en az biri eşleşmeli");
      return;
    }
    if (!mapping.date && !(mapping.year && mapping.month)) {
      toast.error("Tarih veya Yıl+Ay kolonlarını eşleştirin");
      return;
    }

    setCommitting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "commit");
      fd.append("mapping", JSON.stringify(mapping));
      const res = await fetch("/api/v1/import/emissions", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "İçe aktarma başarısız");
        return;
      }
      setCommit(data.data);
      setStep(3);
      if (data.data.imported > 0) {
        toast.success(`${data.data.imported} satır başarıyla içe aktarıldı`);
        // SWR cache: emisyon listesi (filtre varyantları dahil) + tesisler.
        await Promise.all([
          mutate((k) => typeof k === "string" && k.startsWith("/api/emissions")),
          mutate("/api/facilities"),
        ]);
        // Dashboard / tesisler / CBAM sayfalarındaki RSC ağacını da tazele.
        router.refresh();
      } else {
        toast.error("Hiçbir satır içe aktarılamadı");
      }
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <StepIndicator step={step} />

      {step === 1 && (
        <Step1Upload
          file={file}
          onFileChange={setFile}
          onContinue={runPreview}
          busy={previewing}
        />
      )}

      {step === 2 && preview && (
        <Step2Mapping
          preview={preview}
          mapping={mapping}
          onMappingChange={setMapping}
          onBack={reset}
          onCommit={runCommit}
          busy={committing}
        />
      )}

      {step === 3 && commit && <Step3Result commit={commit} onReset={reset} />}
    </div>
  );
}
