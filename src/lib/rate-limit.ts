import type { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-response";
import { logger } from "@/lib/logger";

/**
 * Basit in-memory rate limiter — fixed window sayacı.
 *
 * Kullanım:
 *
 *   const rl = checkRateLimit({ key: `contact:${ip}`, limit: 5, windowMs: 60_000 });
 *   if (!rl.ok) return rl.response;
 *
 * Tasarım kararları:
 *   • In-memory Map → tek sunucu instance için yeterli. Çoklu instance veya
 *     edge runtime için Redis / Upstash gibi paylaşımlı store gerekir; helper
 *     interface'ı aynı kalır, sadece backend değişir.
 *   • Map sınırsız büyümesin diye her erişimde "expired" kayıtları temizler.
 *   • Cevap: 429 + `Retry-After` header'ı (saniye). Frontend bu header'ı
 *     `setTimeout` ile bekleyebilir.
 *
 * Üretim notları:
 *   • Sunucu yeniden başlarsa sayaçlar sıfırlanır → kasıtlı, sadece kötüye
 *     kullanımı yavaşlatmak için bir hız tümseği niteliğinde.
 *   • Kritik (parasal) endpoint'lerde Redis tabanlı bir limiter şart.
 */

interface Bucket {
  count: number;
  resetAt: number; // epoch ms
}

const buckets = new Map<string, Bucket>();

/** Tek elemanlık erişim — eskimiş bucket'ı temizler. */
function getBucket(key: string, now: number): Bucket | null {
  const b = buckets.get(key);
  if (!b) return null;
  if (b.resetAt <= now) {
    buckets.delete(key);
    return null;
  }
  return b;
}

/** Periyodik temizlik — Map çok büyürse fırsatçı silme tetikler. */
function pruneIfLarge(now: number) {
  if (buckets.size < 5000) return;
  buckets.forEach((b, k) => {
    if (b.resetAt <= now) buckets.delete(k);
  });
}

export interface RateLimitOptions {
  /** Benzersiz anahtar — ör. `"contact:" + ip` */
  key: string;
  /** Pencere içinde izin verilen maksimum istek. */
  limit: number;
  /** Pencere uzunluğu (ms). */
  windowMs: number;
}

export type RateLimitResult =
  | { ok: true; remaining: number; resetAt: number }
  | { ok: false; retryAfter: number; resetAt: number; response: NextResponse };

export function checkRateLimit(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  pruneIfLarge(now);

  const existing = getBucket(opts.key, now);
  if (!existing) {
    buckets.set(opts.key, { count: 1, resetAt: now + opts.windowMs });
    return { ok: true, remaining: opts.limit - 1, resetAt: now + opts.windowMs };
  }

  if (existing.count >= opts.limit) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    logger.warn("Rate limit aşıldı", {
      key: opts.key,
      count: existing.count,
      limit: opts.limit,
      retryAfter,
    });
    const resp = fail(
      "Çok fazla istek gönderdiniz. Lütfen biraz sonra tekrar deneyin.",
      429,
      { retryAfter }
    );
    resp.headers.set("Retry-After", String(retryAfter));
    return { ok: false, retryAfter, resetAt: existing.resetAt, response: resp };
  }

  existing.count += 1;
  return {
    ok: true,
    remaining: opts.limit - existing.count,
    resetAt: existing.resetAt,
  };
}

/**
 * Reverse-proxy header'larından client IP'yi çıkarır. Vercel/Railway/Cloudflare
 * `x-forwarded-for` (ilk IP) veya `x-real-ip` set eder. Production'da
 * proxy arkasındaysak direkt request.ip'ye güvenmiyoruz.
 *
 * Anonim/IP tespit edilemiyorsa "anon" döner — yine de bucket çalışır,
 * tüm anonim trafiği tek bucket'a koyup ortak limiti uygular.
 */
export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "anon";
}
