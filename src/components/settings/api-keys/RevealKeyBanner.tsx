"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Copy, ShieldAlert } from "lucide-react";

/**
 * Yeni oluşturulan API anahtarının plaintext değerini bir KEZ gösteren banner.
 * Kullanıcı kopyaladıktan / "Sakladım, kapat" dedikten sonra parent state'i
 * `null`a çekip banner'ı gizler.
 *
 * Kopyalama feedback'i için yerel "copied" state'i — 1.5 saniye sonra reset.
 */
export function RevealKeyBanner({
  plaintext,
  onClose,
}: {
  plaintext: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(plaintext);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-5">
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-amber-200">
            Anahtarı şimdi kopyalayın — bir daha gösterilmeyecek
          </p>
          <p className="mt-1 text-xs text-amber-300/80">
            CarbonIZ bu anahtarı hash&apos;li olarak saklar; kaybolursa yenisini
            oluşturmanız gerekir.
          </p>

          <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#0B1424] border border-amber-500/20 p-3">
            <code className="flex-1 text-xs font-mono text-amber-100 break-all">
              {plaintext}
            </code>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleCopy}
              className="border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 mr-1" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 mr-1" /> Kopyala
                </>
              )}
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="mt-3 text-amber-300 hover:text-amber-200"
          >
            Sakladım, kapat
          </Button>
        </div>
      </div>
    </div>
  );
}
