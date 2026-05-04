import Link from "next/link";
import { CheckCircle } from "lucide-react";

/**
 * Fiyatlandırma bölümü — 3 plan kartı (Başlangıç/Profesyonel/Enterprise).
 * "Profesyonel" plan `popular` flag ile vurgulanır.
 *
 * Plan verisi `src/lib/plan.ts`'teki PLANS sabitine yakın ama farklı sunum
 * (landing açıklayıcı feature listesi). Buradaki kopyayı tek-kaynağa indirmek
 * için ileride PLANS'ı genişletip burası tüketici hale gelebilir; şimdilik
 * landing içeriği ayrı tutuluyor.
 */
const PLANS = [
  {
    name: "Başlangıç",
    price: "₺15.000",
    period: "/ay",
    features: [
      "1 Tesis",
      "Aylık emisyon takibi",
      "Temel CBAM raporu",
      "E-posta destek",
    ],
    popular: false,
  },
  {
    name: "Profesyonel",
    price: "₺45.000",
    period: "/ay",
    features: [
      "5 Tesis",
      "Gelişmiş emisyon analizi",
      "Otomatik CBAM raporu",
      "Maliyet simülatörü",
      "AI Analiz",
      "Öncelikli destek",
    ],
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Özel Fiyat",
    period: "",
    features: [
      "Sınırsız tesis",
      "API erişimi",
      "Özel entegrasyonlar",
      "Dedicated hesap yöneticisi",
      "SLA garantisi",
    ],
    popular: false,
  },
] as const;

export function Pricing() {
  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-blue-400 tracking-widest uppercase mb-3">
            Fiyatlandırma
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
            İhtiyacınıza Uygun Plan
          </h2>
          <p className="mt-4 text-lg text-slate-400">
            14 gün ücretsiz deneyin. Kredi kartı gerekmez.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto stagger-children">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-2xl border p-8 transition-all duration-300 hover:translate-y-[-4px] ${
                plan.popular
                  ? "border-emerald-500/30 bg-gradient-to-b from-emerald-500/[0.08] to-transparent shadow-lg shadow-emerald-500/[0.05] scale-[1.02]"
                  : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12]"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-1 text-xs font-semibold shadow-lg shadow-emerald-500/20">
                  En Popüler
                </div>
              )}
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              <div className="mt-4 mb-8">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-slate-400 ml-1">{plan.period}</span>
              </div>
              <ul className="space-y-3.5 mb-8">
                {plan.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-center gap-3 text-sm text-slate-300"
                  >
                    <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />{" "}
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.name === "Enterprise" ? "/contact" : "/register"}
                className={`block w-full rounded-xl py-3 text-center text-sm font-semibold transition-all duration-300 ${
                  plan.popular
                    ? "glow-button bg-emerald-600 hover:bg-emerald-500"
                    : "border border-white/10 hover:bg-white/[0.06] hover:border-white/20"
                }`}
              >
                {plan.name === "Enterprise" ? "İletişime Geçin" : "Demo Talep Et"}
              </Link>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
