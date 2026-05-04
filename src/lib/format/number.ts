/**
 * Locale-aware sayı formatlayıcı — TEK kaynak.
 *
 * tr-TR locale: ondalık `,`, binlik `.` (örn. 1.234,56). UI'da görünen
 * hemen her sayı buradan geçer; ham `Number.toFixed()` çağrısı kullanma —
 * locale tutarsızlığına yol açar.
 */
export function formatNumber(num: number, decimals: number = 2): string {
  return num.toLocaleString("tr-TR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
