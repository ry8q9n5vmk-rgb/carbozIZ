import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/permissions";
import { revalidateDashboard } from "@/lib/revalidate";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, notFound, forbidden } from "@/lib/api-response";
import { round2 } from "@/lib/utils";
import { SCOPES, CATEGORIES, UNITS } from "@/lib/import/schema";

/**
 * Emisyon kayıt API'si.
 *
 *   GET    → Liste (opsiyonel facilityId/year/month filtreleri ile)
 *   POST   → Yeni kayıt (tesis + dönem + N giriş satırı)
 *   DELETE → Silme (VERIFIED kayıtları sadece ADMIN silebilir)
 *
 * Scope 3 embedded (hammadde gömülü emisyon) zaten tCO2e/ton biriminde girilir,
 * bu yüzden /1000 bölme uygulanmaz — diğer scope'larda emissionFactor kg/birim
 * geldiği için tona çevrilir.
 */

// ---------------------------------------------------------------------------
// POST body zod şeması — önceden doğrulama yoktu, `entries: null` geldiğinde
// 500 fırlıyordu. Artık tipli ve anlamlı hata mesajı.
// ---------------------------------------------------------------------------
const entrySchema = z.object({
  category: z.enum(CATEGORIES),
  scope: z.enum(SCOPES),
  quantity: z.number().positive(),
  unit: z.enum(UNITS),
  emissionFactor: z.number().positive(),
  notes: z.string().max(500).optional().nullable(),
});

const createRecordSchema = z.object({
  facilityId: z.string().min(1, "Tesis seçimi zorunlu"),
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
  entries: z.array(entrySchema).min(1, "En az bir giriş satırı gerekli"),
  productionTons: z.number().nonnegative().optional(),
  productCnCode: z.string().max(16).optional().nullable(),
});

type EmissionEntryInput = z.infer<typeof entrySchema>;

/**
 * Scope-duyarlı emisyon hesaplama. Birimler:
 *   • Scope 1 & 2: emissionFactor kg-CO2/birim → /1000 ile tona çevir
 *   • Scope 3    : emissionFactor tCO2e/ton (gömülü) → bölme yok
 */
function calculateEmission(entry: EmissionEntryInput): number {
  if (entry.scope === "SCOPE_3_EMBEDDED") {
    return entry.quantity * entry.emissionFactor;
  }
  return (entry.quantity * entry.emissionFactor) / 1000;
}

// ---------------------------------------------------------------------------
// GET — liste + filtre
// ---------------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  const { searchParams } = new URL(req.url);
  const facilityId = searchParams.get("facilityId");
  const year = searchParams.get("year");
  const month = searchParams.get("month");

  const where: Prisma.EmissionRecordWhereInput = {
    facility: { companyId: g.companyId },
  };
  if (facilityId) where.facilityId = facilityId;
  if (year) where.year = parseInt(year);
  if (month) where.month = parseInt(month);

  const records = await prisma.emissionRecord.findMany({
    where,
    include: {
      facility: { select: { name: true, city: true } },
      entries: {
        include: {
          attachments: {
            select: {
              id: true,
              fileName: true,
              fileType: true,
              fileSize: true,
              uploadedAt: true,
            },
          },
        },
      },
    },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  return ok(records);
}

// ---------------------------------------------------------------------------
// POST — yeni kayıt
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const parsed = createRecordSchema.safeParse(await req.json());
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0]?.message ?? "Geçersiz veri", {
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
  }
  const { facilityId, year, month, entries, productionTons, productCnCode } =
    parsed.data;

  // Scope bazında toplamları birikimle hesapla; processedEntries DB'ye
  // yazılmak üzere kg→ton dönüşümü yapılmış + round edilmiş.
  let scope1Total = 0;
  let scope2Total = 0;
  let embeddedTotal = 0;

  const processedEntries = entries.map((entry) => {
    const calculatedEmission = calculateEmission(entry);
    if (entry.scope === "SCOPE_1") scope1Total += calculatedEmission;
    else if (entry.scope === "SCOPE_2") scope2Total += calculatedEmission;
    else if (entry.scope === "SCOPE_3_EMBEDDED") embeddedTotal += calculatedEmission;

    return {
      category: entry.category,
      scope: entry.scope,
      quantity: entry.quantity,
      unit: entry.unit,
      emissionFactor: entry.emissionFactor,
      calculatedEmission: round2(calculatedEmission),
      notes: entry.notes || null,
    };
  });

  const record = await prisma.emissionRecord.create({
    data: {
      facilityId,
      year,
      month,
      scope1Total: round2(scope1Total),
      scope2Total: round2(scope2Total),
      embeddedTotal: round2(embeddedTotal),
      productionTons: productionTons ? Math.max(0, productionTons) : 0,
      productCnCode: productCnCode || null,
      entries: { create: processedEntries },
    },
    include: { entries: true },
  });

  revalidateDashboard();
  return ok(record);
}

// ---------------------------------------------------------------------------
// DELETE — VERIFIED kayıtları sadece ADMIN silebilir (iş kuralı)
// ---------------------------------------------------------------------------
export async function DELETE(req: NextRequest) {
  const g = await requireAuth({ write: true });
  if (!g.ok) return g.response;

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return badRequest("ID gerekli");

  const existing = await prisma.emissionRecord.findUnique({
    where: { id },
    include: { facility: { select: { companyId: true } } },
  });
  if (!existing || existing.facility.companyId !== g.companyId) {
    return notFound("Kayıt bulunamadı");
  }
  if (existing.status === "VERIFIED" && !isAdmin(g.session.user.role)) {
    return forbidden("Doğrulanmış kayıtları yalnızca yönetici silebilir");
  }

  await prisma.emissionRecord.delete({ where: { id } });
  revalidateDashboard();
  return ok({ deleted: true });
}
