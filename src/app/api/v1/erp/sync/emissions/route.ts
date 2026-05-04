import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { API_KEY_HEADER, authenticateApiKey } from "@/lib/api-key";
import { erpSyncPayloadSchema } from "@/lib/import/schema";
import { importEmissionRows } from "@/lib/import/service";
import { revalidateDashboard } from "@/lib/revalidate";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

/**
 * ERP → CarbonIZ otomatik senkronizasyon endpoint'i.
 *
 * Auth       : X-Carboniz-Api-Key header
 * Content    : application/json
 * Payload    : { emissions: EmissionRow[] }   (max 5000 satır)
 * Response   : { success, data: { imported, failed, totalRows, errors[] } }
 *
 * Rate limit:
 *   • Auth öncesi (anonim) — IP bazlı 30 req/dk: kasıtlı bombardıman engeli
 *   • Auth sonrası — API key başına 60 req/dk: yasal kullanımı engellemez
 *     ama tek bir buggy ERP'nin tüm sistemi yüklemesini önler
 *
 * İdempotens: şu anda yok — aynı payload tekrar gelirse duplicate kayıt üretir.
 * İstemci tarafında `referenceDoc` ile deduplikasyon önerilir. Sonraki sürümde
 * referenceDoc + period bazlı unique constraint eklenebilir.
 */

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // Anonim IP-bazlı pre-auth rate limit — auth handshake'i bile yapmadan
  // kötüye kullanan IP'leri yavaşlat.
  const ip = getClientIp(req);
  const ipLimit = checkRateLimit({
    key: `erp-sync-ip:${ip}`,
    limit: 30,
    windowMs: 60_000,
  });
  if (!ipLimit.ok) return ipLimit.response;

  const rawKey = req.headers.get(API_KEY_HEADER);
  const auth = await authenticateApiKey(rawKey);
  if (!auth.ok || !auth.companyId) {
    return NextResponse.json(
      { success: false, error: auth.error || "Yetkisiz" },
      { status: auth.status || 401 }
    );
  }

  // Auth-sonrası API key bazlı limit — geçerli müşteri ama buggy ERP olabilir.
  const keyLimit = checkRateLimit({
    key: `erp-sync-key:${auth.apiKeyId}`,
    limit: 60,
    windowMs: 60_000,
  });
  if (!keyLimit.ok) return keyLimit.response;

  // JSON parse
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz JSON" },
      { status: 400 }
    );
  }

  const parsed = erpSyncPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Payload doğrulanamadı",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const result = await importEmissionRows(parsed.data.emissions, {
    companyId: auth.companyId,
    createdBy: `erp:${auth.apiKeyId}`,
  });

  await prisma.importJob.create({
    data: {
      companyId: auth.companyId,
      source: "ERP_WEBHOOK",
      fileName: null,
      totalRows: result.totalRows,
      importedRows: result.imported,
      failedRows: result.failed,
      errors:
        result.errors.length > 0
          ? JSON.stringify(result.errors.slice(0, 200))
          : null,
      status: result.imported > 0 ? "COMPLETED" : "FAILED",
      createdBy: `erp:${auth.apiKeyId}`,
    },
  });

  // Telemetri — log toplayıcıda ERP entegrasyonlarının sağlığı izlenebilir.
  logger.info("ERP sync tamamlandı", {
    companyId: auth.companyId,
    apiKeyId: auth.apiKeyId,
    imported: result.imported,
    failed: result.failed,
    totalRows: result.totalRows,
  });

  if (result.imported > 0) revalidateDashboard();
  return NextResponse.json({
    success: true,
    data: {
      imported: result.imported,
      failed: result.failed,
      totalRows: result.totalRows,
      errors: result.errors,
    },
  });
}

// Discovery — ERP dev'leri endpoint'in var olduğunu doğrulayabilir.
export async function GET() {
  return NextResponse.json({
    endpoint: "/api/v1/erp/sync/emissions",
    method: "POST",
    auth: `Header: X-Carboniz-Api-Key: ${"ck_live_XXXXXXXX…"}`,
    contentType: "application/json",
    maxRows: 5000,
    rateLimit: "60 req/min per API key, 30 req/min per anonymous IP",
    schema:
      "{ emissions: [{ date|year+month, facilityId|facilityName, category, scope, quantity, unit, emissionFactor, referenceDoc? }] }",
  });
}
