import Link from "next/link";
import {
  Hotel,
  Plane,
  ShoppingBag,
  UtensilsCrossed,
  BarChart3,
  BadgeCheck,
  FileText,
  Cable,
  Leaf,
  ArrowRight,
} from "lucide-react";

/**
 * Otelcilik & Turizm sürdürülebilirlik modülü tanıtım bölümü.
 *
 * CBAM ana fokusunun yanında ikinci ürün dikeyi — otelcilik, restoran, AVM
 * ve turizm acenteleri için karbon ayak izi + sürdürülebilirlik raporlama.
 *
 * Mesajlama: hazır, satılabilir bir ürün gibi sunulur. Hedef sektörler +
 * 4 ana özellik (HCMI, Booking sustainability, GRI/CSRD, PMS entegrasyonu)
 * + demo/iletişim CTA.
 */

const VERTICALS = [
  { icon: Hotel, label: "Oteller & Konaklama", desc: "Otel zincirleri, butik oteller, tatil köyleri" },
  { icon: UtensilsCrossed, label: "Restoran & F&B", desc: "Zincir restoranlar, catering, otel yiyecek" },
  { icon: ShoppingBag, label: "AVM & Perakende", desc: "Alışveriş merkezleri, market zincirleri" },
  { icon: Plane, label: "Turizm Acenteleri", desc: "Tur operatörleri, MICE, seyahat acenteleri" },
] as const;

const FEATURES = [
  {
    icon: BarChart3,
    title: "HCMI Uyumlu Raporlama",
    desc: "Misafir gecesi başına kgCO₂e — Hilton, Marriott, Accor'un kullandığı endüstri standardı (Hotel Carbon Measurement Initiative).",
  },
  {
    icon: BadgeCheck,
    title: "Booking.com Travel Sustainable",
    desc: "Booking.com'un sürdürülebilirlik rozeti için gerekli veri setini otomatik üretin; daha fazla rezervasyon kazanın.",
  },
  {
    icon: FileText,
    title: "GRI & CSRD Standartları",
    desc: "Global Reporting Initiative ve AB Sürdürülebilirlik Raporlama Direktifi uyumlu PDF raporları tek tıkla.",
  },
  {
    icon: Cable,
    title: "PMS Entegrasyonu",
    desc: "Hilton OnQ, Opera PMS, Marriott, Booking.com ve Trivago'dan misafir gecesi + enerji verisini otomatik çekin.",
  },
] as const;

export function HospitalityPreview() {
  return (
    <section id="hospitality" className="relative overflow-hidden bg-[#0D1B2A]">
      {/* Ambient effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 h-[400px] w-[400px] rounded-full bg-sky-500/[0.05] blur-[140px]" />
        <div className="absolute bottom-1/4 right-1/4 h-[400px] w-[400px] rounded-full bg-emerald-500/[0.04] blur-[140px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6">
        {/* Üst başlık */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 mb-5">
            <Leaf className="h-3.5 w-3.5 text-sky-400" />
            <span className="text-xs font-semibold text-sky-300 tracking-wide uppercase">
              Hizmet Sektörü
            </span>
          </div>
          <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
            Otelcilik & Turizm için{" "}
            <span className="bg-gradient-to-r from-sky-400 via-emerald-300 to-emerald-400 bg-clip-text text-transparent">
              Sürdürülebilirlik Modülü
            </span>
          </h2>
          <p className="mt-5 text-lg text-slate-400 max-w-3xl mx-auto leading-relaxed">
            CBAM kapsamı dışındaki sektörler için karbon ayak izi takibi,{" "}
            <span className="text-slate-200 font-medium">Booking.com sustainability rozeti</span>,{" "}
            <span className="text-slate-200 font-medium">HCMI</span> ve{" "}
            <span className="text-slate-200 font-medium">GRI/CSRD</span> uyumlu raporlar — tek
            platform üzerinden.
          </p>
        </div>

        {/* Hedef sektörler şeridi */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-16">
          {VERTICALS.map((v) => (
            <div
              key={v.label}
              className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 hover:border-white/[0.12] hover:bg-white/[0.04] transition-all duration-300"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 ring-1 ring-sky-500/20 mb-3 transition-transform duration-300 group-hover:scale-110">
                <v.icon className="h-5 w-5 text-sky-300" />
              </div>
              <p className="text-sm font-semibold text-white">{v.label}</p>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>

        {/* Özellik kartları */}
        <div className="grid gap-5 sm:grid-cols-2 mb-12">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl border border-white/[0.06] bg-gradient-to-br from-sky-500/[0.04] to-transparent p-6 hover:border-sky-500/20 transition-colors duration-300"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 ring-1 ring-sky-500/20 transition-transform duration-300 group-hover:scale-110">
                  <f.icon className="h-5 w-5 text-sky-300" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.06] via-transparent to-sky-500/[0.04] p-8 sm:p-10 text-center">
          <h3 className="text-2xl font-bold text-white sm:text-3xl">
            Tesisinize özel demo planlayın
          </h3>
          <p className="mt-3 text-slate-400 max-w-xl mx-auto">
            Ekibimiz, otelinizin veya turizm işletmenizin verilerine göre özelleştirilmiş bir
            demo hazırlar ve sürdürülebilirlik raporlama sürecinizi uçtan uca gösterir.
          </p>
          <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/contact?interest=hospitality"
              className="glow-button group inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-base font-semibold hover:bg-emerald-500 transition-all duration-300"
            >
              Demo Talep Et
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-7 py-3.5 text-base font-medium text-slate-300 backdrop-blur-sm hover:bg-white/[0.06] hover:border-white/20 transition-all duration-300"
            >
              Satış Ekibiyle Konuş
            </Link>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
