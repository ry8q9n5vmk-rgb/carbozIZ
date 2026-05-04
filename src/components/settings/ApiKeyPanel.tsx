"use client";

import { useState } from "react";
import { useApi } from "@/lib/client/use-api";
import { IntroBanner } from "./api-keys/IntroBanner";
import { CreateApiKeyForm } from "./api-keys/CreateApiKeyForm";
import { RevealKeyBanner } from "./api-keys/RevealKeyBanner";
import { ApiKeysList } from "./api-keys/ApiKeysList";
import { ApiUsageDocs } from "./api-keys/ApiUsageDocs";
import type { ApiKey, CreatedApiKey } from "./api-keys/types";

/**
 * ERP API anahtarları panel'i — Settings → Entegrasyonlar tab'ı.
 *
 * Faz 8'de şuna parçalandı:
 *   • IntroBanner       — açıklayıcı kart
 *   • CreateApiKeyForm  — Faz 6 `<Form>` + zod, başarıda `onCreated` callback
 *   • RevealKeyBanner   — bir-kez-gösterim plaintext kart
 *   • ApiKeysList       — tablo + iptal aksiyonu
 *   • ApiUsageDocs      — webhook URL + payload + cURL kopyalama yardımcıları
 *
 * Bu dosya sadece composition + reveal banner state'i + SWR data flow.
 */
export default function ApiKeyPanel() {
  const { data: keys = [], isLoading } = useApi<ApiKey[]>("/api/api-keys");

  // CreateApiKeyForm başarıyla bir anahtar oluşturduğunda plaintext'i parent'a
  // verir → bu state ile RevealKeyBanner gösterilir. Banner kapatılınca null'a
  // çekilip plaintext bellekten silinir.
  const [newlyCreated, setNewlyCreated] = useState<CreatedApiKey | null>(null);

  return (
    <div className="space-y-6">
      <IntroBanner />

      <CreateApiKeyForm onCreated={setNewlyCreated} />

      {newlyCreated && (
        <RevealKeyBanner
          plaintext={newlyCreated.plaintext}
          onClose={() => setNewlyCreated(null)}
        />
      )}

      <ApiKeysList keys={keys} loading={isLoading} />

      <ApiUsageDocs />
    </div>
  );
}
