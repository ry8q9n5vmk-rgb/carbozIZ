import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendAdminNotification } from "@/lib/email";
import { ok, badRequest, serverError } from "@/lib/api-response";
import { SECTOR_LABELS } from "@/lib/labels/sectors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

/**
 * Demo / abonelik talebi endpoint'i (ana sayfa formu).
 *
 * Not: "register" ismi geçmiş — ancak burada kullanıcı hesabı AÇILMIYOR;
 * sadece SupportTicket oluşuyor ve satış ekibine mail gidiyor. Aktif hesap,
 * destek ekibinin manuel onayıyla daha sonra oluşturulur.
 *
 * Rate limit: IP başına dakikada 3 talep — public form, abuse koruması.
 */

export async function POST(request: NextRequest) {
  const rl = checkRateLimit({
    key: `register:${getClientIp(request)}`,
    limit: 3,
    windowMs: 60_000,
  });
  if (!rl.ok) return rl.response;

  try {
    const body = await request.json();
    const { name, email, companyName, sector, phone, message } = body;

    if (!name || !email || !companyName || !sector) {
      return badRequest("Lütfen zorunlu alanları doldurun.");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return badRequest("Geçerli bir e-posta adresi girin.");
    }

    const sectorLabel = SECTOR_LABELS[sector] ?? sector;
    const companyNameStr = String(companyName).slice(0, 200);

    const ticket = await prisma.supportTicket.create({
      data: {
        name: String(name).slice(0, 200),
        email: String(email).slice(0, 200),
        company: companyNameStr,
        subject: `Demo / Abonelik Talebi - ${companyNameStr.slice(0, 100)}`,
        category: "BILLING",
        message: [
          `Sektör: ${sectorLabel}`,
          phone ? `Telefon: ${String(phone).slice(0, 50)}` : null,
          "",
          message ? String(message).slice(0, 4000) : "Demo / abonelik bilgisi talep ediyorum.",
        ]
          .filter(Boolean)
          .join("\n"),
      },
    });

    const ticketShortId = ticket.id.slice(-6).toUpperCase();

    const mail = await sendAdminNotification({
      from: "CarbonIZ Sales <onboarding@resend.dev>",
      replyTo: ticket.email,
      subject: `[CarbonIZ Demo #${ticketShortId}] ${companyNameStr}`,
      heading: "Yeni Demo / Abonelik Talebi",
      subheading: `CarbonIZ · Talep #${ticketShortId}`,
      fields: [
        { label: "Ad Soyad", value: String(name) },
        { label: "E-posta", value: String(email), link: `mailto:${email}` },
        { label: "Firma", value: companyNameStr },
        { label: "Sektör", value: sectorLabel, highlight: true },
        ...(phone ? [{ label: "Telefon", value: String(phone) }] : []),
      ],
      message: message ? String(message) : undefined,
      note: "Bu kayıt ücretsiz erişim talebidir. Hesap aktivasyonu manuel onay gerektirir.",
      footer: `Bu e-postayı yanıtladığınızda doğrudan ${email} adresine ulaşır.`,
    });

    return ok(
      {
        ticketId: ticketShortId,
        mailSent: mail.sent,
        mailError: mail.sent ? null : mail.error,
      },
      { status: 201 }
    );
  } catch (error) {
    logger.error("Demo talebi işlenemedi", { error });
    return serverError("Talebiniz işlenirken bir hata oluştu.");
  }
}
