"use client";

import { useApi } from "@/lib/client/use-api";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import type { SettingsResponse } from "@/components/settings/types";

/**
 * Ayarlar sayfası — thin orchestrator.
 *
 * `/api/settings` GET tek bir cevapta user + company + factors döner. Her
 * tab içeride bu veriyi prop olarak alır; mutation sonrası SWR cache'i
 * `mutate("/api/settings")` ile yenilenir → tüm tab'lar tutarlı kalır.
 */
export default function SettingsPage() {
  const { data, isLoading, error, refresh } = useApi<SettingsResponse>(
    "/api/settings"
  );

  if (isLoading) {
    return <div className="text-center text-gray-400 py-12">Yükleniyor...</div>;
  }

  if (error || !data) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 mb-3">Ayarlar yüklenemedi.</p>
        <button
          onClick={() => refresh()}
          className="text-sm text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
        >
          Yeniden dene
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Ayarlar</h1>
        <p className="text-gray-400">
          Şirket ve kullanıcı ayarlarınızı yönetin
        </p>
      </div>

      <SettingsTabs data={data} />
    </div>
  );
}
