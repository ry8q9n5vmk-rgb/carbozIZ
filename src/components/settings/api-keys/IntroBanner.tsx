"use client";

import { Plug } from "lucide-react";

/**
 * ERP entegrasyonu açıklayıcı banner.
 */
export function IntroBanner() {
  return (
    <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.04] p-4">
      <div className="flex items-center gap-2 mb-2">
        <Plug className="h-4 w-4 text-sky-400" />
        <span className="text-sm font-semibold text-sky-300">
          ERP Entegrasyon Anahtarları
        </span>
      </div>
      <p className="text-xs text-slate-400 leading-relaxed">
        SAP, Netsis, Logo, Microsoft Dynamics veya kendi IT altyapınızdaki
        herhangi bir sistem, bu anahtarla CarbonIZ&apos;e günlük/saatlik emisyon
        verisi gönderebilir. Anahtar yalnızca oluşturulduğu an bir kez gösterilir
        — güvenli bir yerde saklayın.
      </p>
    </div>
  );
}
