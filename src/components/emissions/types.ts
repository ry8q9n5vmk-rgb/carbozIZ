/**
 * Emisyon listesinde kullanılan tipler. Page + table + row-actions paylaşır.
 *
 * `EmissionRecord` API'den dönen "liste" varyantıdır — entries yalnızca
 * attachments sayısı için (length) okunur, dolayısıyla detay alanlar opsiyonel.
 */

export interface EmissionsFacility {
  id: string;
  name: string;
}

export interface EmissionRecordRow {
  id: string;
  year: number;
  month: number;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal: number | null;
  productionTons: number;
  productCnCode: string | null;
  status: string;
  facility: { name: string; city?: string };
  entries: Array<{
    id: string;
    attachments?: Array<{ id: string }>;
  }>;
}

export interface EmissionsListFilters {
  facility: string;
  year: string;
  status: string;
}
