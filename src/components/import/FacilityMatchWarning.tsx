"use client";

import { AlertTriangle, Check, CheckCircle2, X } from "lucide-react";
import type { FacilityMatch } from "./types";

/**
 * Step 2'de tesis adı kolonu seçildikten sonra gösterilen uyarı/onay paneli:
 *   • Eşleşmeyen tesis adı varsa amber uyarı + DB'deki mevcut listeyi göster
 *   • Hepsi eşleşiyorsa yeşil onay banner'ı
 *   • Hiçbir tesis adı çıkarılamadıysa null döner
 */
export function FacilityMatchWarning({ match }: { match: FacilityMatch | null }) {
  if (!match) return null;

  const { matched, unmatched, available } = match;
  const hasUnmatched = unmatched.length > 0;
  const hasMatched = matched.length > 0;

  if (!hasUnmatched && !hasMatched) return null;

  if (hasUnmatched) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-4 space-y-3">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-200">
                {unmatched.length} tesis adı veritabanında bulunamadı
              </p>
              <p className="text-xs text-amber-300/70 mt-0.5">
                Bu satırlar içe aktarılamaz. Excel&apos;deki tesis adlarını
                düzeltin veya eksik tesisleri yeni sekmede ekleyin.
              </p>
            </div>
          </div>
          <a
            href="/dashboard/facilities"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors shrink-0"
          >
            + Tesis Ekle
          </a>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-amber-400 font-medium mb-1">
              Eşleşmeyen adlar (dosyada):
            </p>
            <ul className="space-y-0.5">
              {unmatched.map((name) => (
                <li
                  key={name}
                  className="text-slate-300 flex items-center gap-1.5"
                >
                  <X className="h-3 w-3 text-red-400 shrink-0" />
                  {name}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-emerald-400 font-medium mb-1">
              Mevcut tesisler (veritabanında):
            </p>
            {available.length === 0 ? (
              <p className="text-slate-500 italic">
                Henüz tesis eklenmemiş.{" "}
                <a
                  href="/dashboard/facilities"
                  className="text-sky-400 underline"
                >
                  Tesis ekleyin →
                </a>
              </p>
            ) : (
              <ul className="space-y-0.5">
                {available.map((f) => (
                  <li
                    key={f.id}
                    className="text-slate-300 flex items-center gap-1.5"
                  >
                    <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                    {f.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Tüm tesisler eşleşti
  return (
    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] px-4 py-3 flex items-center gap-2 text-sm text-emerald-300">
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      Tüm tesis adları veritabanıyla eşleşti ({matched.length} tesis).
    </div>
  );
}
