import type { NextResponse } from "next/server";
import { validateEori } from "@/lib/eori";
import { badRequest } from "@/lib/api-response";

/**
 * Şirketin EORI numarasını CBAM portalı çıktıları (XML/PDF) üretilmeden
 * önce doğrulayan tek-kaynak guard.
 *
 * Önceden 3 farklı route'ta birebir aynı 8-12 satırlık blok vardı:
 *   • POST /api/cbam            → rapor oluşturma
 *   • GET  /api/cbam/[id]/xml   → XML export
 *   • GET  /api/cbam/[id]/pdf   → PDF export
 *
 * Kullanım:
 *
 *   const eori = requireValidEori(report.company.taxId);
 *   if (!eori.ok) return eori.response;
 *   // ... eori.value normalize edilmiş güvenli string'tir.
 *
 * Discriminated union döner; TypeScript "ok" dalında `value` non-null garanti eder.
 */
export type EoriGuardResult =
  | { ok: true; value: string }
  | { ok: false; response: NextResponse };

export function requireValidEori(taxId: string | null | undefined): EoriGuardResult {
  const result = validateEori(taxId);
  if (!result.valid) {
    return {
      ok: false,
      response: badRequest(
        "Şirket EORI numarası geçerli değil. Lütfen Ayarlar → Şirket Bilgileri bölümünden geçerli bir EORI girin (ör: DE123456789012).",
        { detail: result.error ?? null, field: "taxId" }
      ),
    };
  }
  return { ok: true, value: result.normalized! };
}
