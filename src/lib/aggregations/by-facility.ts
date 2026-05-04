/**
 * Tesis bazlı emisyon agregasyonu — TEK kaynak.
 *
 * Önceden 3 ayrı yerde aynı reduce loop'u vardı:
 *   • src/app/api/analysis/route.ts   (string'e formatlanmış halde)
 *   • src/app/api/cbam/[id]/pdf/route.ts (Map-based)
 *   • UI'da gerektiğinde inline (potansiyel)
 *
 * Bu helper sadece SAYI üretir; consumer (UI/PDF/AI) kendi formatlamasını yapar.
 * Böylece dashboard ham number, AI dataContext string, PDF autoTable string —
 * hepsi aynı kaynaktan beslenir.
 */

export interface FacilityAggregate {
  facilityId: string;
  name: string;
  city: string;
  scope1: number;
  scope2: number;
  embedded: number;
  /** scope1 + scope2 + embedded */
  total: number;
}

interface RecordLike {
  facilityId: string;
  facility: { name: string; city: string };
  scope1Total: number;
  scope2Total: number;
  embeddedTotal?: number | null;
}

/**
 * Kayıt listesini tesis ID'sine göre grupla; her tesis için scope toplamları
 * ve genel toplam hesapla. Sıralama: tesis adına göre alfabetik.
 *
 * Boş listede boş dizi döner.
 */
export function aggregateByFacility(records: RecordLike[]): FacilityAggregate[] {
  const map = new Map<string, FacilityAggregate>();

  for (const r of records) {
    const existing = map.get(r.facilityId);
    if (existing) {
      existing.scope1 += r.scope1Total;
      existing.scope2 += r.scope2Total;
      existing.embedded += r.embeddedTotal ?? 0;
      existing.total = existing.scope1 + existing.scope2 + existing.embedded;
    } else {
      const scope1 = r.scope1Total;
      const scope2 = r.scope2Total;
      const embedded = r.embeddedTotal ?? 0;
      map.set(r.facilityId, {
        facilityId: r.facilityId,
        name: r.facility.name,
        city: r.facility.city,
        scope1,
        scope2,
        embedded,
        total: scope1 + scope2 + embedded,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "tr"));
}
