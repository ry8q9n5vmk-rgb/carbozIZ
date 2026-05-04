import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

/**
 * CarbonIZ API anahtarı yaşam döngüsü.
 *
 * Format:
 *   ck_live_<24 random bytes base64url>      (toplam 40 karakter)
 *   └──┬──┘ └─────┬─────┘
 *   sabit    gizli kısım; ilk 8 hanesi "prefix" olarak saklanır
 *
 * Tam key yalnızca oluşturulduğu an döndürülür. DB'de bcrypt hash'i tutulur.
 * Doğrulama: header'dan gelen key'in prefix'i ile index'li lookup → bcrypt compare.
 */

export const API_KEY_PREFIX = "ck_live_";
export const API_KEY_HEADER = "x-carboniz-api-key"; // Next.js header isimlerini küçültür

const SECRET_LENGTH_BYTES = 24; // base64url → 32 karakter
const VISIBLE_PREFIX_LENGTH = 8;

export interface GeneratedApiKey {
  plaintext: string; // ck_live_....... — kullanıcıya bir kez gösterilir
  prefix: string;    // DB'de index'lenir — UI'da "ck_live_a1B2c3D4…" gibi kısaltılarak gösterilir
  hash: string;      // bcrypt
}

/** Yeni bir API anahtarı üretir ve hash'ini hesaplar. */
export async function generateApiKey(): Promise<GeneratedApiKey> {
  const randomPart = crypto
    .randomBytes(SECRET_LENGTH_BYTES)
    .toString("base64url");
  const plaintext = `${API_KEY_PREFIX}${randomPart}`;
  const prefix = randomPart.slice(0, VISIBLE_PREFIX_LENGTH);
  const hash = await bcrypt.hash(plaintext, 10);
  return { plaintext, prefix, hash };
}

/** UI'da maskeli göstermek için: ck_live_a1B2c3D4••••••••••••••••••••••• */
export function maskApiKey(prefix: string): string {
  return `${API_KEY_PREFIX}${prefix}${"•".repeat(24)}`;
}

export interface ApiKeyAuthResult {
  ok: boolean;
  status: number;
  error?: string;
  companyId?: string;
  apiKeyId?: string;
}

/**
 * Header'daki API anahtarını doğrular.
 * Başarılı ise ilgili şirketin companyId ve apiKey kaydını döndürür.
 * Aynı anda `lastUsedAt` alanını günceller (telemetri).
 */
export async function authenticateApiKey(
  rawKey: string | null
): Promise<ApiKeyAuthResult> {
  if (!rawKey || !rawKey.startsWith(API_KEY_PREFIX)) {
    return { ok: false, status: 401, error: "API anahtarı eksik veya geçersiz format" };
  }
  const secret = rawKey.slice(API_KEY_PREFIX.length);
  if (secret.length < VISIBLE_PREFIX_LENGTH) {
    return { ok: false, status: 401, error: "Geçersiz API anahtarı" };
  }
  const prefix = secret.slice(0, VISIBLE_PREFIX_LENGTH);

  // prefix index'li — sabit-zaman lookup.
  const candidates = await prisma.apiKey.findMany({
    where: { prefix, revokedAt: null },
    select: { id: true, keyHash: true, companyId: true },
  });

  for (const cand of candidates) {
    const match = await bcrypt.compare(rawKey, cand.keyHash);
    if (match) {
      // Non-blocking: eşzamanlı güncelleme — hata olsa da auth başarılı.
      prisma.apiKey
        .update({ where: { id: cand.id }, data: { lastUsedAt: new Date() } })
        .catch(() => {});
      return {
        ok: true,
        status: 200,
        companyId: cand.companyId,
        apiKeyId: cand.id,
      };
    }
  }

  return { ok: false, status: 401, error: "API anahtarı doğrulanamadı" };
}
