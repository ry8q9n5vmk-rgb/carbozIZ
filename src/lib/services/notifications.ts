import { prisma } from "@/lib/prisma";

/**
 * Bildirim servis katmanı.
 *
 * Önceden `app/api/notifications/route.ts` GET içinde 5 ayrı kuralı (no-facility,
 * draft kayıt, recently verified, draft rapor, no-report) tek bir if/loop
 * yığınında çalıştırıyordu. Yeni kural eklemek "if-spagetti" üretiyordu.
 *
 * Yeni mimari: her kural saf bir `Notification[]` üreten async fonksiyondur.
 * `getNotifications()` orchestrator hepsini Promise.all ile koşturup birleştirir
 * ve tarihe göre sıralar. Yeni kural eklemek = bu dosyaya bir fonksiyon eklemek.
 */

export type NotificationType = "warning" | "info" | "success" | "danger";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string;
  /** ISO string — orchestrator desc sıralar. */
  createdAt: string;
}

interface CompanyContext {
  companyId: string;
}

// ---------------------------------------------------------------------------
// Kurallar — her biri kendi DB sorgusunu yapar; saf veri döner.
// ---------------------------------------------------------------------------

async function ruleNoFacilities(ctx: CompanyContext): Promise<Notification[]> {
  const count = await prisma.facility.count({ where: { companyId: ctx.companyId } });
  if (count > 0) return [];
  return [
    {
      id: "no-facilities",
      type: "warning",
      title: "Tesis bulunmuyor",
      message: "Emisyon takibi için önce bir tesis eklemelisiniz.",
      href: "/dashboard/facilities",
      createdAt: new Date().toISOString(),
    },
  ];
}

async function ruleDraftRecords(ctx: CompanyContext): Promise<Notification[]> {
  const records = await prisma.emissionRecord.findMany({
    where: { facility: { companyId: ctx.companyId }, status: "DRAFT" },
    include: { facility: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
    take: 5,
  });
  return records.map((r) => ({
    id: `draft-${r.id}`,
    type: "warning",
    title: "Doğrulanmamış emisyon kaydı",
    message: `${r.facility.name} — ${r.month}/${r.year} kaydı taslak durumda.`,
    href: "/dashboard/emissions",
    createdAt: r.updatedAt.toISOString(),
  }));
}

async function ruleRecentVerified(ctx: CompanyContext): Promise<Notification[]> {
  const records = await prisma.emissionRecord.findMany({
    where: { facility: { companyId: ctx.companyId }, status: "VERIFIED" },
    include: { facility: { select: { name: true } } },
    orderBy: { updatedAt: "desc" },
    take: 3,
  });
  return records.map((r) => ({
    id: `verified-${r.id}`,
    type: "success",
    title: "Emisyon kaydı doğrulandı",
    message: `${r.facility.name} — ${r.month}/${r.year} kaydı onaylandı.`,
    href: "/dashboard/emissions",
    createdAt: r.updatedAt.toISOString(),
  }));
}

async function ruleDraftReports(ctx: CompanyContext): Promise<Notification[]> {
  const reports = await prisma.cbamReport.findMany({
    where: { companyId: ctx.companyId, status: "DRAFT" },
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  return reports.map((rep) => ({
    id: `report-${rep.id}`,
    type: "info",
    title: "CBAM raporu taslak",
    message: `${rep.year} Q${rep.quarter} raporu sonlandırılmayı bekliyor.`,
    href: "/dashboard/cbam",
    createdAt: rep.createdAt.toISOString(),
  }));
}

async function ruleNoReport(ctx: CompanyContext): Promise<Notification[]> {
  const latest = await prisma.cbamReport.findFirst({
    where: { companyId: ctx.companyId },
    orderBy: [{ year: "desc" }, { quarter: "desc" }],
  });
  if (latest) return [];
  return [
    {
      id: "no-report",
      type: "danger",
      title: "CBAM raporu oluşturulmamış",
      message:
        "Henüz hiç CBAM raporu oluşturmadınız. AB uyum süreci için gereklidir.",
      href: "/dashboard/cbam",
      createdAt: new Date().toISOString(),
    },
  ];
}

// ---------------------------------------------------------------------------
// Orchestrator — tüm kuralları çalıştırır + birleştirir + tarihe göre sıralar.
// ---------------------------------------------------------------------------

const RULES: Array<(ctx: CompanyContext) => Promise<Notification[]>> = [
  ruleNoFacilities,
  ruleDraftRecords,
  ruleRecentVerified,
  ruleDraftReports,
  ruleNoReport,
];

export async function getNotifications(companyId: string): Promise<Notification[]> {
  const ctx: CompanyContext = { companyId };
  const groups = await Promise.all(RULES.map((r) => r(ctx)));
  return groups.flat().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
