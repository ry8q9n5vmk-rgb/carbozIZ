/**
 * Locale-aware para birimi formatlayıcı — TEK kaynak.
 *
 * tr-TR locale + 2 ondalık (min=max=2) → tutarlı "1.596,00 €" / "1.596,00 ₺"
 * çıktısı. CBAM maliyeti (EUR), abonelik (TRY) ve simülatör tasarruflarında
 * kullanılır.
 */
export function formatCurrency(num: number, currency: string = "EUR"): string {
  return num.toLocaleString("tr-TR", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
