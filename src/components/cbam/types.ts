/**
 * CBAM dashboard sayfasında kullanılan tipler.
 * Sunucu tarafı `prisma.cbamReport` + `lib/cbam/refresh-detection.ts` çıktısının
 * client görünümüdür.
 */

export interface CbamReportRow {
  id: string;
  year: number;
  quarter: number | null;
  reportType: "QUARTERLY" | "ANNUAL";
  status: "DRAFT" | "SUBMITTED" | "FINAL";
  totalEmbeddedEmissions: number;
  estimatedCbamCost: number;
  euEtsPrice: number;
  createdAt: string;
  verifierId: string | null;
  verifierStatement: string | null;
  /** detectReportRefreshState çıktısı — yalnızca GET /api/cbam üzerinden gelir. */
  liveTotal?: number;
  liveCost?: number;
  needsRefresh?: boolean;
  mostRecentEmissionChange?: string | null;
}

export interface CbamReportAttachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  emissionEntry: {
    id: string;
    category: string;
    scope: string;
    quantity: number;
    unit: string;
    emissionRecord: {
      year: number;
      month: number;
      facility: { name: string };
    };
  };
}
