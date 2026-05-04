import { Resend } from "resend";

/**
 * E-posta gönderimi için tek nokta.
 *
 * Daha önce `/api/contact` ve `/api/register` neredeyse aynı 50 satırlık
 * HTML şablonu + escapeHtml fonksiyonunu kopyalıyordu. Artık iki route da
 * alan-değer listesi ve opsiyonel mesaj geçiyor, render burada tek yerde.
 *
 * Kullanım:
 *
 *   await sendAdminNotification({
 *     subject: "[CarbonIZ Ticket #ABC123] Konu",
 *     heading: "Yeni Destek Talebi",
 *     subheading: "CarbonIZ · Ticket #ABC123",
 *     replyTo: "kullanici@firma.com",
 *     fields: [
 *       { label: "Ad Soyad", value: "Ali Veli" },
 *       { label: "E-posta", value: "a@b.com", link: "mailto:a@b.com" },
 *       { label: "Kategori", value: "Hata", highlight: true },
 *     ],
 *     message: "Uzun serbest metin",
 *     footer: "Bu e-postayı yanıtlarsanız direkt Ali Veli'ye ulaşır.",
 *   });
 */

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL ?? "destek@carboniz.com";

export interface EmailField {
  label: string;
  value: string;
  /** Emerald rozet ile vurgulu göster (kategori, sektör vb.) */
  highlight?: boolean;
  /** Link (mailto:, tel:) — verilirse value linkli görüntülenir */
  link?: string;
}

export interface AdminNotificationOptions {
  /** E-posta konusu (from=CarbonIZ ... default) */
  subject: string;
  /** `from` override etmek istenirse — örn. "CarbonIZ Sales <...>" */
  from?: string;
  /** Reply-To — kullanıcının e-postası verilmeli ki direkt cevaplanabilsin */
  replyTo?: string;
  /** Header H1 */
  heading: string;
  /** Header H1 altındaki küçük etiket */
  subheading: string;
  fields: EmailField[];
  /** Opsiyonel serbest metin kutusu */
  message?: string;
  /** Opsiyonel vurgu kutusu (örn. "Bu kayıt manuel onay ister") */
  note?: string;
  /** Alt yazı (varsa) */
  footer?: string;
}

export type EmailResult =
  | { sent: true; error: null }
  | { sent: false; error: string };

export async function sendAdminNotification(
  opts: AdminNotificationOptions
): Promise<EmailResult> {
  if (!process.env.RESEND_API_KEY) {
    return { sent: false, error: "RESEND_API_KEY ayarlanmamış" };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: opts.from ?? "CarbonIZ <onboarding@resend.dev>",
      to: SUPPORT_EMAIL,
      replyTo: opts.replyTo,
      subject: opts.subject,
      html: renderHtml(opts),
    });

    if (result.error) {
      return { sent: false, error: result.error.message ?? "Mail gönderilemedi" };
    }
    return { sent: true, error: null };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Mail gönderme hatası",
    };
  }
}

/** XSS önleme — template'e kullanıcı girdisi koyarken çağır. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ---------------------------------------------------------------------------
// HTML render — tüm stiller inline (e-posta istemcileri <style> tag'ini siler).
// ---------------------------------------------------------------------------

function renderHtml(opts: AdminNotificationOptions): string {
  const rows = opts.fields.map((f) => renderRow(f)).join("");
  const messageBlock = opts.message ? renderMessageBlock(opts.message) : "";
  const noteBlock = opts.note ? renderNoteBlock(opts.note) : "";
  const footerBlock = opts.footer ? renderFooter(opts.footer) : "";

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #f8fafc; padding: 32px; border-radius: 16px;">
      <div style="border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 16px; margin-bottom: 24px;">
        <h1 style="margin: 0; font-size: 20px; color: #10b981;">${escapeHtml(opts.heading)}</h1>
        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">${escapeHtml(opts.subheading)}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        ${rows}
      </table>
      ${messageBlock}
      ${noteBlock}
      ${footerBlock}
    </div>
  `.trim();
}

function renderRow(f: EmailField): string {
  const safeValue = escapeHtml(f.value);
  let valueCell: string;

  if (f.highlight) {
    valueCell = `<span style="background: rgba(16,185,129,0.1); color: #10b981; padding: 4px 10px; border-radius: 6px; font-size: 12px;">${safeValue}</span>`;
  } else if (f.link) {
    valueCell = `<a href="${escapeHtml(f.link)}" style="color: #60a5fa; text-decoration: none;">${safeValue}</a>`;
  } else {
    valueCell = safeValue;
  }

  return `<tr><td style="padding: 8px 0; color: #94a3b8; width: 120px;">${escapeHtml(f.label)}</td><td style="padding: 8px 0; color: #f8fafc;">${valueCell}</td></tr>`;
}

function renderMessageBlock(message: string): string {
  return `
    <div style="margin-top: 24px; padding: 20px; background: rgba(255,255,255,0.03); border-radius: 12px; border: 1px solid rgba(255,255,255,0.06);">
      <p style="margin: 0 0 8px; font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em;">Mesaj</p>
      <p style="margin: 0; color: #f8fafc; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
    </div>
  `;
}

function renderNoteBlock(note: string): string {
  return `
    <div style="margin-top: 24px; padding: 16px; background: rgba(16,185,129,0.06); border: 1px solid rgba(16,185,129,0.15); border-radius: 12px; font-size: 13px; color: #a7f3d0;">
      ${escapeHtml(note)}
    </div>
  `;
}

function renderFooter(footer: string): string {
  return `
    <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 11px; color: #64748b;">
      ${escapeHtml(footer)}
    </div>
  `;
}
