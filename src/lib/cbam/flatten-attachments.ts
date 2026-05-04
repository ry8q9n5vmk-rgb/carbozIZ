/**
 * EmissionRecord ağacındaki tüm `Attachment`'ları düz bir liste haline getirir.
 *
 * Şu an PDF route'unda kullanılıyor (ekler tablosu); ileride XML / dashboard
 * "tüm belgeler" görünümü de aynı helper'a bağlanabilir. Helper saf veri
 * üretir; ay etiketi (Türkçe/ASCII) consumer tarafında biçimlendirilir.
 *
 * Önceki spagetti:
 *   const attachmentRows = rawRecords.flatMap((r) =>
 *     r.entries.flatMap((e) =>
 *       e.attachments.map((a) => ({ fileName: a.fileName, ..., facilityName: r.facility.name, period: ... }))
 *     )
 *   );
 *
 * Yeni:
 *   const flat = flattenAttachments(rawRecords);
 *   const rows = flat.map((a) => ({ ...a, period: `${MONTH_LABELS[a.month-1]} ${a.year}` }));
 */

export interface FlatAttachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: Date;
  facilityName: string;
  /** 1-12 */
  month: number;
  year: number;
  category: string;
  scope: string;
}

interface RecordLike {
  month: number;
  year: number;
  facility: { name: string };
  entries: Array<{
    category: string;
    scope: string;
    attachments: Array<{
      id: string;
      fileName: string;
      fileType: string;
      fileSize: number;
      uploadedAt: Date;
    }>;
  }>;
}

export function flattenAttachments(records: RecordLike[]): FlatAttachment[] {
  return records.flatMap((r) =>
    r.entries.flatMap((e) =>
      e.attachments.map((a) => ({
        id: a.id,
        fileName: a.fileName,
        fileType: a.fileType,
        fileSize: a.fileSize,
        uploadedAt: a.uploadedAt,
        facilityName: r.facility.name,
        month: r.month,
        year: r.year,
        category: e.category,
        scope: e.scope,
      }))
    )
  );
}
