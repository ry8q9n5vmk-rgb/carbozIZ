/**
 * CBAM "geçerli ürün kaydı" filtresi — TEK kaynak.
 *
 * Önceden iki farklı yerde tanımlanıyordu:
 *   • src/lib/cbam-xml.ts                    (`isValidCbamGood`)
 *   • src/lib/emission-totals.ts             (`isValidCbamRecord`)
 *
 * Aynı iş kuralı: AB CBAM portalı geçerli CN kodu + pozitif üretim miktarı
 * olmayan kayıtları (hayalet/placeholder) reddeder. Bu fonksiyon o eleme
 * mantığının canonical formudur:
 *
 *   • productCnCode boş, null veya "UNKNOWN" ise → false
 *   • productionTons ≤ 0 veya finite değilse → false
 *
 * Tüketiciler:
 *   • emission-totals.ts (footprint hesabında "cbam-eligible" sayar)
 *   • lib/cbam/xml/* (quarterly + annual builder'lar; <CbamGood> filtresi)
 *   • api/cbam/[id]/xml + pdf route'ları (cleanRecords filtresi)
 */
export function isValidCbamGood(r: {
  productionTons?: number | null;
  productCnCode?: string | null;
}): boolean {
  const cn = (r.productCnCode ?? "").trim().toUpperCase();
  if (!cn || cn === "UNKNOWN") return false;
  const p = r.productionTons ?? 0;
  if (!Number.isFinite(p) || p <= 0) return false;
  return true;
}
