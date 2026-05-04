/**
 * ERP API anahtarı tipleri — `/api/api-keys` GET çıktısının client görünümü.
 */

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  maskedKey: string;
  lastUsedAt: string | null;
  createdAt: string;
  revokedAt: string | null;
  status: "ACTIVE" | "REVOKED";
}

export interface CreatedApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  /** ⚠︎ plaintext yalnız bu yanıtta döner; gösterildikten sonra silinmeli. */
  plaintext: string;
}
