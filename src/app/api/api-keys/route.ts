import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateApiKey, maskApiKey } from "@/lib/api-key";
import { z } from "zod";
import { requireAuth } from "@/lib/api-guard";
import { ok, badRequest, fail } from "@/lib/api-response";

/**
 * Şirketin ERP entegrasyon anahtarları.
 * Tüm endpoint'ler yalnız ADMIN rolüne açık — USER bile göremez.
 */

const createSchema = z.object({
  name: z.string().min(2).max(60),
});

export async function GET() {
  const g = await requireAuth({ manageUsers: true });
  if (!g.ok) return g.response;

  const keys = await prisma.apiKey.findMany({
    where: { companyId: g.companyId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      lastUsedAt: true,
      createdAt: true,
      revokedAt: true,
    },
  });

  return ok(
    keys.map((k) => ({
      ...k,
      maskedKey: maskApiKey(k.prefix),
      status: k.revokedAt ? "REVOKED" : "ACTIVE",
    }))
  );
}

export async function POST(req: NextRequest) {
  const g = await requireAuth({ manageUsers: true });
  if (!g.ok) return g.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0]?.message || "Geçersiz veri");
  }

  // Basit rate limit: şirket başına en fazla 10 aktif anahtar.
  const activeCount = await prisma.apiKey.count({
    where: { companyId: g.companyId, revokedAt: null },
  });
  if (activeCount >= 10) {
    return fail("En fazla 10 aktif API anahtarına sahip olabilirsiniz", 429);
  }

  const { plaintext, prefix, hash } = await generateApiKey();
  const key = await prisma.apiKey.create({
    data: {
      companyId: g.companyId,
      name: parsed.data.name.trim(),
      prefix,
      keyHash: hash,
      createdBy: g.session.user.id,
    },
    select: { id: true, name: true, prefix: true, createdAt: true },
  });

  return ok({
    ...key,
    // ⚠︎ plaintext yalnız bu yanıtta döner, bir daha asla gösterilmez.
    plaintext,
  });
}
