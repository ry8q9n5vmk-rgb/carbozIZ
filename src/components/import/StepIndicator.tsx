"use client";

import { Check } from "lucide-react";
import type { WizardStep } from "./types";

const STEPS: { id: WizardStep; label: string; desc: string }[] = [
  { id: 1, label: "Dosya", desc: "CSV veya Excel yükleyin" },
  { id: 2, label: "Eşleştirme", desc: "Kolonları sistem alanlarına eşleyin" },
  { id: 3, label: "Sonuç", desc: "İçe aktarma özeti" },
];

/**
 * Üst tarafta 3 adımlı progress bar — aktif/tamamlanmış/bekliyor görsel
 * durumlarını yansıtır.
 */
export function StepIndicator({ step }: { step: WizardStep }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {STEPS.map((s) => {
        const active = step === s.id;
        const done = step > s.id;
        return (
          <div
            key={s.id}
            className={`rounded-xl border p-4 transition-colors ${
              active
                ? "border-emerald-500/40 bg-emerald-500/[0.06]"
                : done
                  ? "border-emerald-500/20 bg-[#0F172A]"
                  : "border-white/10 bg-[#0F172A]"
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                  done
                    ? "bg-emerald-500 text-white"
                    : active
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-white/10 text-slate-400"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : s.id}
              </div>
              <p
                className={`text-sm font-semibold ${
                  active || done ? "text-white" : "text-slate-400"
                }`}
              >
                {s.label}
              </p>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 pl-8">{s.desc}</p>
          </div>
        );
      })}
    </div>
  );
}
