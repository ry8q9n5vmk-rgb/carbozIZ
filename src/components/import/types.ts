/**
 * Excel/CSV import wizard'ında paylaşılan tipler.
 * Server tarafı `/api/v1/import/emissions` endpoint'inin preview + commit
 * cevap shape'lerine karşılık gelir.
 */

export type WizardStep = 1 | 2 | 3;

export interface FacilityMatch {
  matched: string[];
  unmatched: string[];
  available: { id: string; name: string }[];
}

export interface PreviewData {
  fileName: string;
  sheetName: string;
  headers: string[];
  rowCount: number;
  sampleRows: Record<string, unknown>[];
  suggestedMapping: Record<string, string>;
  systemFields: string[];
  facilityMatch: FacilityMatch | null;
}

export interface ImportRowError {
  row: number;
  field?: string;
  message: string;
}

export interface CommitData {
  imported: number;
  failed: number;
  totalRows: number;
  errors: ImportRowError[];
  recordIds: string[];
}

/**
 * Sistem alanlarının kullanıcı dostu etiketleri + (R)equired işaretleri.
 * UI'daki sıralama da buradan.
 */
export const FIELD_LABELS: Record<
  string,
  { label: string; required: boolean; hint?: string }
> = {
  date: { label: "Tarih", required: false, hint: "year+month yoksa zorunlu" },
  year: { label: "Yıl", required: false, hint: "date yoksa month ile birlikte zorunlu" },
  month: { label: "Ay", required: false, hint: "date yoksa year ile birlikte zorunlu" },
  facilityId: { label: "Tesis ID", required: false, hint: "ID yoksa Tesis Adı kullanılır" },
  facilityName: { label: "Tesis Adı", required: false },
  category: { label: "Kategori / Yakıt", required: true },
  scope: { label: "Kapsam (SCOPE_1/2/3_EMBEDDED)", required: true },
  quantity: { label: "Miktar", required: true },
  unit: { label: "Birim", required: true },
  emissionFactor: { label: "Emisyon Faktörü", required: true },
  notes: { label: "Not", required: false },
  referenceDoc: { label: "Belge / Fatura No", required: false },
  productionTons: { label: "Üretim (ton)", required: false },
  productCnCode: { label: "CN/GTİP Kodu", required: false },
};
