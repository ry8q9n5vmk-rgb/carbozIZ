import { NextResponse } from "next/server";

/**
 * Standart API response sarmalayıcıları.
 *
 * Projede önceden iki farklı format kullanılıyordu:
 *   - `{ success: true, data }` / `{ success: false, error }`
 *   - `{ error }` (success alanı olmayan)
 *
 * Artık tüm route'lar bu helper'ları kullanır → frontend de her zaman
 * `res.success` üzerinden dallanır, kod tek tip olur.
 */

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [k: string]: JsonValue };

export function ok<T>(data: T, init?: { status?: number }) {
  return NextResponse.json({ success: true, data }, { status: init?.status ?? 200 });
}

export function fail(
  error: string,
  status: number = 400,
  extra?: Record<string, JsonValue>
) {
  return NextResponse.json(
    { success: false, error, ...(extra ?? {}) },
    { status }
  );
}

// Yaygın kısayollar — okunuşu uzun yazımdan daha net.
export const unauthorized = (msg = "Yetkisiz erişim") => fail(msg, 401);
export const forbidden = (msg = "Bu işlem için yetkiniz yok") => fail(msg, 403);
export const notFound = (msg = "Bulunamadı") => fail(msg, 404);
export const badRequest = (msg: string, extra?: Record<string, JsonValue>) =>
  fail(msg, 400, extra);
export const serverError = (msg = "Sunucu hatası") => fail(msg, 500);
