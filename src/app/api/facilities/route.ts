import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPlan } from "@/lib/plan";
import { revalidateDashboard } from "@/lib/revalidate";
import { computeFootprintTotals } from "@/lib/emission-totals";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, fail, serverError } from "@/lib/api-response";
import { round2 } from "@/lib/utils";
import { logger } from "@/lib/logger";

/**
 * Tesis (üretim sahası) API'si.
 *
 *   GET  → Şirketin tesisleri + her biri için dashboard ile tutarlı emisyon
 *          toplamları + "eksik veri" göstergesi.
 *   POST → Yeni tesis (plan limiti uygulanır).
 */

const createFacilitySchema = z.object({
  name: z.string().min(1, "Tesis adı zorunlu").max(200),
  city: z.string().min(1, "Şehir zorunlu").max(100),
  description: z.string().max(2000).optional().nullable(),
});

// ---------------------------------------------------------------------------
// GET
// ---------------------------------------------------------------------------
export async function GET() {
  try {
    const g = await requireAuth();
    if (!g.ok) return g.response;

    // Tek gerçek kaynak: computeFootprintTotals() dashboard, PDF, XML ve CBAM
    // raporuyla BİREBİR aynı sayıyı üretir. Önceden liste Scope 3 (embedded)
    // toplamını atlıyordu → ör. İzmir Çelik Tesisi dashboard'da 1.622,29
    // tCO₂e iken listede 26,29 görünüyordu. O bug bu kaynağa bağlanarak
    // giderildi.
    const facilities = await prisma.facility.findMany({
      where: { companyId: g.companyId },
      include: {
        _count: { select: { emissionRecords: true } },
        emissionRecords: {
          select: {
            scope1Total: true,
            scope2Total: true,
            embeddedTotal: true,
            productionTons: true,
            productCnCode: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = facilities.map((facility) => {
      const fp = computeFootprintTotals(facility.emissionRecords);

      // "Eksik veri" sinyali — AB portalı CN kodu ve üretim miktarını
      // zorunlu kılar. Frontend bu bayrakla liste satırında amber uyarı
      // gösterir (AlertTriangle + "N eksik" rozeti).
      const incompleteRecords = facility.emissionRecords.filter(
        (r) =>
          !r.productCnCode ||
          r.productCnCode.trim().length === 0 ||
          !r.productionTons ||
          r.productionTons <= 0
      ).length;

      return {
        id: facility.id,
        name: facility.name,
        city: facility.city,
        description: facility.description,
        createdAt: facility.createdAt,
        emissionCount: facility._count.emissionRecords,
        totalScope1: round2(fp.scope1),
        totalScope2: round2(fp.scope2),
        totalScope3: round2(fp.scope3),
        totalEmission: round2(fp.total),
        incompleteRecords,
      };
    });

    return ok(result);
  } catch (error) {
    logger.error("Tesisler getirilemedi", { error });
    return serverError();
  }
}

// ---------------------------------------------------------------------------
// POST
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const g = await requireAuth({ write: true });
    if (!g.ok) return g.response;

    const parsed = createFacilitySchema.safeParse(await request.json());
    if (!parsed.success) {
      return badRequest(parsed.error.issues[0]?.message ?? "Geçersiz veri");
    }
    const { name, city, description } = parsed.data;

    // Plan bazlı tesis sayısı limiti — Free=1, Pro=5, Enterprise=∞
    const company = await prisma.company.findUnique({
      where: { id: g.companyId },
      select: { plan: true },
    });
    const plan = getPlan(company?.plan);
    const currentCount = await prisma.facility.count({
      where: { companyId: g.companyId },
    });

    if (currentCount >= plan.facilityLimit) {
      return fail(
        `${plan.label} planında en fazla ${plan.facilityLimit} tesis ekleyebilirsiniz. Daha fazlası için planınızı yükseltin.`,
        403,
        { code: "PLAN_LIMIT", plan: plan.key, limit: plan.facilityLimit }
      );
    }

    const facility = await prisma.facility.create({
      data: {
        name,
        city,
        description: description || null,
        companyId: g.companyId,
      },
    });

    revalidateDashboard();
    return ok(facility, { status: 201 });
  } catch (error) {
    logger.error("Tesis oluşturulamadı", { error });
    return serverError();
  }
}
