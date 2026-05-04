/**
 * Aylık emisyon agregasyonu — TEK kaynak.
 *
 * Önceden 3 yerde aynı 12-ay reduce loop'u vardı:
 *   • src/app/dashboard/page.tsx          (12 ay zorunlu, scope3 dahil)
 *   • src/app/api/analysis/route.ts       (12 ay; total=0 olanlar sonradan filtrelenir)
 *   • src/app/api/cbam/[id]/pdf/route.ts  (startMonth..endMonth aralığı)
 *
 * Bu helper sadece SAYI üretir; ay etiketi (Türkçe/ASCII) ve maliyet hesabı
 * consumer'a bırakılır.
 *
 * Range parametresi opsiyonel — verilmezse 12 ay (1..12) üretilir, böylece
 * pre-fill'li grafik/dağılım için boş aylar da satır halinde gelir.
 */

export interface MonthlyAggregate {
  month: number; // 1..12
  scope1: number;
  scope2: number;
  embedded: number;
  /** scope1 + scope2 + embedded */
  total: number;
}

interface RecordLike {
  month: number;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal?: number | null;
}

/**
 * Verilen kayıtları ay numarasına göre topla. Aralıktaki TÜM aylar için
 * (veri yoksa bile) sıfır-değerli satır üretilir → grafik / tablo
 * tutarlı kalır.
 *
 * @param records Kayıt listesi (yıl filtresi caller tarafında yapılır)
 * @param range startMonth..endMonth (1..12, inclusive). Default: tüm yıl.
 */
export function aggregateByMonth(
  records: RecordLike[],
  range: { startMonth: number; endMonth: number } = { startMonth: 1, endMonth: 12 }
): MonthlyAggregate[] {
  const result: MonthlyAggregate[] = [];

  for (let m = range.startMonth; m <= range.endMonth; m++) {
    let scope1 = 0;
    let scope2 = 0;
    let embedded = 0;
    for (const r of records) {
      if (r.month !== m) continue;
      scope1 += r.scope1Total;
      scope2 += r.scope2Total;
      embedded += r.embeddedTotal ?? 0;
    }
    result.push({
      month: m,
      scope1,
      scope2,
      embedded,
      total: scope1 + scope2 + embedded,
    });
  }

  return result;
}
