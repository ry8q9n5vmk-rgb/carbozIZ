/**
 * Statü etiketleri ve rozet sınıfları — TEK kaynak.
 *
 * İki farklı statü ailesi:
 *   • EmissionRecord.status  → DRAFT | PENDING | VERIFIED | REJECTED
 *   • CbamReport.status      → DRAFT | SUBMITTED  (legacy: FINAL → SUBMITTED'e map'lenir)
 *
 * Önceden `lib/permissions.ts` içinde tanımlıydı; ama permissions modülü
 * yetkilendirme **mantığını** tutmalı, görsel etiketleri değil. Faz 2'de
 * bu görsel kısım buraya alındı; permissions sadece state machine + rol
 * kontrolüyle ilgilenir.
 *
 * Rozet sınıfları Tailwind class string'leridir; UI bileşenleri (`Badge`)
 * bunu doğrudan className olarak kullanır.
 */

import type { EmissionStatus } from "@/lib/permissions";

// --- Emisyon kaydı (EmissionRecord) -----------------------------------------

export const STATUS_LABELS: Record<EmissionStatus, string> = {
  DRAFT: "Taslak",
  PENDING: "Onay Bekliyor",
  VERIFIED: "Doğrulandı",
  REJECTED: "Reddedildi",
};

export const STATUS_BADGE_CLASSES: Record<EmissionStatus, string> = {
  DRAFT: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  PENDING: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  VERIFIED: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  REJECTED: "bg-red-500/20 text-red-300 border-red-500/30",
};

// --- CBAM raporu (CbamReport) -----------------------------------------------

export type CbamReportStatus = "DRAFT" | "SUBMITTED";

export const CBAM_REPORT_STATUS_LABELS: Record<CbamReportStatus, string> = {
  DRAFT: "Taslak",
  SUBMITTED: "Gönderildi",
};

export const CBAM_REPORT_STATUS_BADGE_CLASSES: Record<CbamReportStatus, string> = {
  DRAFT: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  SUBMITTED: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
};

/** Legacy "FINAL" değerini SUBMITTED'e indirger; bilinmiyorsa DRAFT'a düşer. */
export function normalizeCbamReportStatus(s: string | null | undefined): CbamReportStatus {
  if (s === "SUBMITTED" || s === "FINAL") return "SUBMITTED";
  return "DRAFT";
}
