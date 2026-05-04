import { CheckCircle, Globe, Lock, Shield } from "lucide-react";

/**
 * Güven barı — sertifika/uyumluluk rozetleri (SSL, GDPR, ISO, AB CBAM).
 */
const ITEMS = [
  { icon: Lock, label: "256-bit SSL" },
  { icon: Globe, label: "GDPR Uyumlu" },
  { icon: Shield, label: "ISO 14064" },
  { icon: CheckCircle, label: "AB CBAM Onaylı" },
] as const;

export function TrustBar() {
  return (
    <section className="relative bg-[#0D1B2A]">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-16 text-slate-500">
          {ITEMS.map((t) => (
            <div key={t.label} className="flex items-center gap-2 text-sm">
              <t.icon className="h-4 w-4" />
              <span>{t.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
