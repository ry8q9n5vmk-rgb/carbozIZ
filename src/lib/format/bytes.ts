/**
 * Tek nokta byte formatlayıcı.
 *
 * Hem dashboard UI'ı (`app/dashboard/cbam/page.tsx`) hem de PDF builder
 * (`lib/pdf/cbam-report/utils.ts`) burayı kullanır. Önceden iki yerde
 * birebir aynı 5 satır vardı.
 */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
