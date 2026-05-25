"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle, Factory, Hotel } from "lucide-react";

/**
 * Sekmeli fiyatlandırma bölümü.
 *
 * İki dikey pazar = iki ayrı plan seti:
 *   • CBAM Sanayi    — Çelik/alüminyum/çimento/gübre üreticileri
 *   • Otelcilik & Turizm — Otel, restoran, AVM, turizm işletmeleri
 *
 * Bir CBAM müşterisi ile bir otel müdürü farklı fiyat algısına sahip
 * (üreticiler ₺50K/ay'a alışkın, oteller ₺5-15K bandını arar). Aynı sayfada
 * yan yana göstermek yerine tab ile ayırıyoruz → ziyaretçi kendi pazarına
 * odaklanır, fiyat şokuyla kaçmaz.
 *
 * Tab varsayılanı `cbam` — landing'in ana mesajı CBAM odaklı.
 * Otelcilik bölümünden gelen kullanıcılar URL hash (#hospitality-pricing)
 * ile direkt otelcilik tab'ına yönlendirilebilir (gelecekte eklenir).
 */

type PricingTrack = "cbam" | "hospitality";

interface Plan {
  name: string;
  price: string;
  period: string;
  features: string[];
  popular: boolean;
  ctaHref: string;
  ctaLabel: string;
}

const CBAM_PLANS: Plan[] = [
  {
    name: "Başlangıç",
    price: "₺15.000",
    period: "/ay",
    features: [
      "1 Tesis",
      "Aylık emisyon takibi",
      "Temel CBAM raporu",
      "AB Portalı uyumlu XML",
      "E-posta destek",
    ],
    popular: false,
    ctaHref: "/register",
    ctaLabel: "Demo Talep Et",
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
    ctaHref: "/register",
    ctaLabel: "Demo Talep Et",
  },
  {
    name: "Enterprise",
    price: "Özel Fiyat",
    period: "",
    features: [
      "Sınırsız tesis",
      "ERP API erişimi",
      "Özel entegrasyonlar",
      "Dedicated hesap yöneticisi",
      "SLA garantisi",
    ],
    popular: false,
    ctaHref: "/contact",
    ctaLabel: "İletişime Geçin",
  },
];

const HOSPITALITY_PLANS: Plan[] = [
  {
    name: "Butik",
    price: "₺4.500",
    period: "/ay",
    features: [
      "1 otel / lokasyon",
      "Aylık enerji, su, atık takibi",
      "Misafir gecesi başına kgCO₂e",
      "Booking.com Sustainability veri seti",
      "E-posta destek",
    ],
    popular: false,
    ctaHref: "/contact?interest=hospitality",
    ctaLabel: "Demo Talep Et",
  },
  {
    name: "Zincir",
    price: "₺15.000",
    period: "/ay",
    features: [
      "5 lokasyon",
      "HCMI uyumlu raporlama",
      "GRI & CSRD PDF rapor",
      "Booking.com + Trivago entegrasyonu",
      "AI sürdürülebilirlik analizi",
      "Öncelikli destek",
    ],
    popular: true,
    ctaHref: "/contact?interest=hospitality",
    ctaLabel: "Demo Talep Et",
  },
  {
    name: "Kurumsal",
    price: "Özel Fiyat",
    period: "",
    features: [
      "Sınırsız lokasyon",
      "PMS entegrasyonu (Hilton OnQ, Opera, Marriott)",
      "MICE & kurumsal müşteri raporları",
      "API erişimi",
      "Dedicated hesap yöneticisi",
      "SLA garantisi",
    ],
    popular: false,
    ctaHref: "/contact?interest=hospitality",
    ctaLabel: "İletişime Geçin",
  },
];

const TRACK_META: Record<
  PricingTrack,
  { label: string; icon: typeof Factory; subtitle: string }
> = {
  cbam: {
    label: "CBAM Sanayi",
    icon: Factory,
    subtitle: "Çelik, alüminyum, çimento ve gübre üreticileri için CBAM uyum paketleri.",
  },
  hospitality: {
    label: "Otelcilik & Turizm",
    icon: Hotel,
    subtitle: "Otel, restoran ve turizm işletmeleri için sürdürülebilirlik raporlama paketleri.",
  },
};

export function Pricing() {
  const [track, setTrack] = useState<PricingTrack>("cbam");
  const plans = track === "cbam" ? CBAM_PLANS : HOSPITALITY_PLANS;
  const meta = TRACK_META[track];

  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="text-center mb-10">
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

        {/* Sektör tab'ları — fiyatlandırma seti değiştirir */}
        <div className="mb-12 flex justify-center">
          <div
            role="tablist"
            aria-label="Sektör seçimi"
            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1 backdrop-blur"
          >
            {(Object.keys(TRACK_META) as PricingTrack[]).map((key) => {
              const m = TRACK_META[key];
              const active = track === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTrack(key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <m.icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sektör altyazısı */}
        <p className="text-center text-sm text-slate-400 max-w-2xl mx-auto mb-12">
          {meta.subtitle}
        </p>

        {/* Plan kartları */}
        <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto stagger-children">
          {plans.map((plan) => (
            <div
              key={`${track}-${plan.name}`}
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
                    <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.ctaHref}
                className={`block w-full rounded-xl py-3 text-center text-sm font-semibold transition-all duration-300 ${
                  plan.popular
                    ? "glow-button bg-emerald-600 hover:bg-emerald-500"
                    : "border border-white/10 hover:bg-white/[0.06] hover:border-white/20"
                }`}
              >
                {plan.ctaLabel}
              </Link>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
