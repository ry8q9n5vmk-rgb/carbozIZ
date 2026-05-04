import { z } from "zod";

/**
 * Import + ERP webhook için paylaşılan Zod şemaları.
 *
 * Kural: 1 satır = 1 EmissionEntry.
 * Importer çalışırken aynı (facility, year, month) anahtarına sahip satırları
 * tek bir EmissionRecord altında gruplar.
 */

export const SCOPES = ["SCOPE_1", "SCOPE_2", "SCOPE_3_EMBEDDED"] as const;
export type ImportScope = (typeof SCOPES)[number];

export const UNITS = ["KWH", "M3", "LITER", "KG", "TON"] as const;
export type ImportUnit = (typeof UNITS)[number];

export const CATEGORIES = [
  "NATURAL_GAS",
  "DIESEL",
  "FUEL_OIL",
  "LPG",
  "COAL",
  "ELECTRICITY",
  "STEAM",
  "RAW_STEEL_BILLET",
  "RAW_STEEL_SCRAP",
  "RAW_IRON_ORE",
  "RAW_COKE",
  "RAW_LIMESTONE",
  "RAW_ALUMINA",
  "RAW_BAUXITE",
  "RAW_ALUMINUM_INGOT",
  "RAW_FERROALLOY",
  "RAW_OTHER",
  "OTHER",
] as const;
export type ImportCategory = (typeof CATEGORIES)[number];

// ---------------------------------------------------------------------------
// Tek satır şeması — hem CSV/XLSX hem de ERP webhook'u bunu üretir.
// ---------------------------------------------------------------------------

export const emissionRowSchema = z
  .object({
    // Dönem: ya (year, month) ya da tek "date" alanı gelir. Validator bunu çözer.
    year: z.number().int().min(2000).max(2100).optional(),
    month: z.number().int().min(1).max(12).optional(),
    date: z.string().optional(), // ISO veya dd.mm.yyyy

    // Tesis: facilityId veya facilityName. Adıyla gelirse sunucuda lookup edilir.
    facilityId: z.string().min(1).optional(),
    facilityName: z.string().min(1).optional(),

    category: z.enum(CATEGORIES),
    scope: z.enum(SCOPES),
    quantity: z.number().positive(),
    unit: z.enum(UNITS),
    emissionFactor: z.number().positive(),

    notes: z.string().max(500).optional(),
    referenceDoc: z.string().max(120).optional(), // Fatura no / dökümantasyon

    productionTons: z.number().nonnegative().optional(),
    productCnCode: z.string().max(16).optional(),
  })
  .refine(
    (r) => r.facilityId || r.facilityName,
    { message: "facilityId veya facilityName zorunludur", path: ["facilityId"] }
  )
  .refine(
    (r) => (r.year != null && r.month != null) || !!r.date,
    { message: "year+month veya date alanı zorunludur", path: ["date"] }
  );

export type EmissionRow = z.infer<typeof emissionRowSchema>;

// ERP webhook payload: array of rows
export const erpSyncPayloadSchema = z.object({
  emissions: z.array(z.record(z.string(), z.any())).min(1).max(5000),
});
export type ErpSyncPayload = z.infer<typeof erpSyncPayloadSchema>;

/**
 * Satır bazlı hata şekli. UI'da tablo olarak gösterilir, DB'de
 * ImportJob.errors JSON string olarak tutulur.
 */
export interface RowError {
  row: number;
  field?: string;
  message: string;
}
