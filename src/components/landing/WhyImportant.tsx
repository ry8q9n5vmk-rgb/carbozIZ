import { CheckCircle, Shield, Zap } from "lucide-react";

/**
 * "Neden Önemli? — CBAM Nedir" bölümü. Üç kart: yasal zorunluluk, mali etki,
 * CarbonIZ çözümü.
 */
const ITEMS = [
  {
    icon: Shield,
    title: "AB Yasal Zorunluluk",
    desc: "2026'dan itibaren AB'ye ihracat yapan firmaların karbon emisyon raporlaması zorunlu hale geliyor.",
    color: "text-red-400",
    bg: "from-red-500/10 to-red-500/[0.02]",
    ring: "ring-red-500/10",
  },
  {
    icon: Zap,
    title: "Mali Etki",
    desc: "Raporlanmayan veya yüksek emisyonlu ürünler için ek karbon vergisi ödenmesi gerekecek.",
    color: "text-amber-400",
    bg: "from-amber-500/10 to-amber-500/[0.02]",
    ring: "ring-amber-500/10",
  },
  {
    icon: CheckCircle,
    title: "CarbonIZ Çözümü",
    desc: "Otomatik emisyon hesaplama, CBAM rapor oluşturma ve maliyet simülasyonu ile tam uyum sağlayın.",
    color: "text-emerald-400",
    bg: "from-emerald-500/10 to-emerald-500/[0.02]",
    ring: "ring-emerald-500/10",
  },
] as const;

export function WhyImportant() {
  return (
    <section className="relative bg-[#0D1B2A]">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-emerald-400 tracking-widest uppercase mb-3">
            Neden Önemli?
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
            CBAM Nedir?
          </h2>
          <p className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto">
            AB&apos;ye ithal edilen karbon yoğun ürünlerden, üretim emisyonlarına
            göre alınan bir sınırda karbon vergisidir.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3 stagger-children">
          {ITEMS.map((item) => (
            <div
              key={item.title}
              className={`premium-card p-8 ring-1 ${item.ring}`}
            >
              <div
                className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${item.bg}`}
              >
                <item.icon className={`h-6 w-6 ${item.color}`} />
              </div>
              <h3 className="mb-3 text-xl font-semibold">{item.title}</h3>
              <p className="text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
