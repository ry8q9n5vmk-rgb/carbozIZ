import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendAdminNotification } from "@/lib/email";
import { ok, badRequest, serverError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

/**
 * Destek talebi oluşturma endpoint'i.
 *
 * Akış:
 *   1. Rate limit (IP başına 5 istek / dakika) — public form, abuse koruması
 *   2. Form verisini doğrula (minimum zorunlu alanlar + e-posta regex)
 *   3. DB'ye SupportTicket olarak yaz
 *   4. destek@carboniz.com adresine bildirim maili gönder (Resend via lib/email)
 *   5. UI'da gösterilecek kısa ticket ID'yi döndür
 *
 * Mail gönderimi başarısız olsa da talep DB'de kaydedilir — UI mailError ile
 * uyarı gösterir ama kullanıcıyı bloklamaz.
 */

const CATEGORY_LABELS: Record<string, string> = {
  GENERAL: "Genel Soru",
  BUG: "Hata Bildirimi",
  FEATURE: "Özellik Talebi",
  BILLING: "Faturalama",
  OTHER: "Diğer",
};

export async function POST(req: NextRequest) {
  // Rate limit — IP başına dakikada 5 talep. Anonim/spam form'larını yavaşlat.
  const rl = checkRateLimit({
    key: `contact:${getClientIp(req)}`,
    limit: 5,
    windowMs: 60_000,
  });
  if (!rl.ok) return rl.response;

  try {
    const body = await req.json();
    const { name, email, company, subject, category, message } = body;

    if (!name || !email || !subject || !message) {
      return badRequest("Lütfen zorunlu alanları doldurun.");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return badRequest("Geçerli bir e-posta adresi girin.");
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        name: String(name).slice(0, 200),
        email: String(email).slice(0, 200),
        company: company ? String(company).slice(0, 200) : null,
        subject: String(subject).slice(0, 300),
        category: CATEGORY_LABELS[category] ? category : "GENERAL",
        message: String(message).slice(0, 5000),
      },
    });

    const ticketShortId = ticket.id.slice(-6).toUpperCase();
    const categoryLabel = CATEGORY_LABELS[ticket.category] ?? "Genel Soru";

    const mail = await sendAdminNotification({
      from: "CarbonIZ Support <onboarding@resend.dev>",
      replyTo: ticket.email,
      subject: `[CarbonIZ Ticket #${ticketShortId}] ${ticket.subject}`,
      heading: "Yeni Destek Talebi",
      subheading: `CarbonIZ · Ticket #${ticketShortId}`,
      fields: [
        { label: "Ad Soyad", value: ticket.name },
        { label: "E-posta", value: ticket.email, link: `mailto:${ticket.email}` },
        ...(ticket.company ? [{ label: "Firma", value: ticket.company }] : []),
        { label: "Kategori", value: categoryLabel, highlight: true },
        { label: "Konu", value: ticket.subject },
      ],
      message: ticket.message,
      footer: `Bu e-postayı yanıtladığınızda doğrudan ${ticket.email} adresine ulaşır.`,
    });

    if (!mail.sent) {
      logger.warn("Destek bildirim maili gönderilemedi", {
        ticketId: ticket.id,
        error: mail.error,
      });
    }

    return ok({
      ticketId: ticketShortId,
      mailSent: mail.sent,
      mailError: mail.sent ? null : mail.error,
    });
  } catch (error) {
    logger.error("Destek talebi işlenemedi", { error });
    return serverError("Talebiniz işlenirken bir hata oluştu.");
  }
}
