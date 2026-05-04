import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/prisma";
import { getPlan } from "@/lib/plan";
import { requireAuth } from "@/lib/api-guard";
import { fail, notFound, serverError } from "@/lib/api-response";
import { buildAnalysisContext } from "@/lib/services/analysis-context";
import { buildAnalysisPrompt } from "@/lib/services/analysis-prompt";

/**
 * AI Analiz endpoint'i — thin handler.
 *
 *   1. Auth + plan + ANTHROPIC_API_KEY kontrolü
 *   2. `buildAnalysisContext()` ile firma verisini hazırla (DB sorguları,
 *      footprint, dağılımlar, dataContext string, summary)
 *   3. `buildAnalysisPrompt()` ile prompt'u oluştur
 *   4. Anthropic Claude'a gönder, hata varsa anlamlı status code ile geri dön
 *
 * Veri hesabı + prompt template servis katmanına çıktı (Faz 4); bu route
 * sadece HTTP / dış servis sınırını yönetiyor.
 */
export async function POST() {
  const g = await requireAuth();
  if (!g.ok) return g.response;

  // --- 1a. Plan kontrolü --------------------------------------------------
  const planCompany = await prisma.company.findUnique({
    where: { id: g.companyId },
    select: { plan: true },
  });
  if (!getPlan(planCompany?.plan).features.aiAnalysis) {
    return fail(
      "AI Analiz Profesyonel veya Enterprise planına özeldir.",
      403,
      { code: "PLAN_REQUIRED" }
    );
  }

  // --- 1b. ANTHROPIC_API_KEY env ------------------------------------------
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // 503: konfig eksik (geçici degraded state); 500 yerine semantik daha doğru.
    return fail("ANTHROPIC_API_KEY tanımlı değil. .env dosyasına ekleyin.", 503);
  }

  // --- 2. Veri bağlamını servisten al -------------------------------------
  const ctx = await buildAnalysisContext(g.companyId);
  if (!ctx) return notFound("Firma bulunamadı");

  // --- 3. Prompt'u inşa et + 4. Anthropic'e gönder ------------------------
  const client = new Anthropic({ apiKey });
  const prompt = buildAnalysisPrompt(ctx);

  let message;
  try {
    message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });
  } catch (err: unknown) {
    const e = err as { error?: { error?: { message?: string } }; message?: string };
    const msg = e?.error?.error?.message || e?.message || "";
    if (msg.includes("credit balance")) {
      return fail(
        "Anthropic hesabınızda yeterli kredi yok. console.anthropic.com adresinden kredi yükleyin.",
        402
      );
    }
    if (msg.includes("invalid x-api-key") || msg.includes("Invalid API Key")) {
      return fail(
        "API anahtarı geçersiz. .env dosyasındaki ANTHROPIC_API_KEY değerini kontrol edin.",
        401
      );
    }
    return serverError(`AI analiz hatası: ${msg || "Bilinmeyen hata"}`);
  }

  const content = message.content[0];
  const analysisText = content.type === "text" ? content.text : "";

  // NOT: AnalysisClient.tsx `analysis` + `summary` shape'ini bekliyor.
  // Faz 6'da client + server beraber ortak `ok()` envelope'una alınacak.
  return NextResponse.json({
    success: true,
    analysis: analysisText,
    summary: ctx.summary,
  });
}
