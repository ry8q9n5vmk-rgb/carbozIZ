"use client";

import { CheckCircle2, AlertTriangle } from "lucide-react";
import type { EoriValidationResult } from "@/lib/eori";

/**
 * EORI durumu banner'ı — yeni rapor diyaloğunun üst kısmında gösterilir.
 * Geçersizse Ayarlar'a yönlendiren link içerir.
 */
export function EoriStatusBanner({
  taxId,
  result,
}: {
  taxId: string | null;
  result: EoriValidationResult;
}) {
  return (
    <div
      className={`p-3 rounded-lg text-xs border flex items-start gap-2 ${
        result.valid
          ? "border-emerald-500/20 bg-emerald-500/[0.04] text-emerald-200"
          : "border-red-500/30 bg-red-500/[0.06] text-red-200"
      }`}
    >
      {result.valid ? (
        <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-400" />
      ) : (
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-red-400" />
      )}
      <div className="flex-1">
        <p className="font-semibold">
          Şirket EORI:{" "}
          <span className="font-mono">{taxId || "(kayıtlı değil)"}</span>
        </p>
        {!result.valid && (
          <p className="mt-0.5">
            {result.error}.{" "}
            <a
              href="/dashboard/settings"
              className="underline hover:text-white"
            >
              Ayarlar → Şirket Bilgileri
            </a>{" "}
            bölümünden güncelleyin.
          </p>
        )}
      </div>
    </div>
  );
}
