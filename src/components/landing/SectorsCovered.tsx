import { Beaker, Factory, Shield, Zap } from "lucide-react";

/**
 * "Etkilenen Sektörler" bölümü — Çelik, Alüminyum, Çimento, Gübre.
 * Renkler her sektör için özel; dropshadow + scale hover efekti.
 */
const SECTORS = [
  {
    icon: Factory,
    name: "Çelik",
    color: "from-slate-400/20 to-slate-500/5",
    ring: "ring-slate-500/10",
    iconColor: "text-slate-300",
  },
  {
    icon: Zap,
    name: "Alüminyum",
    color: "from-blue-400/20 to-blue-500/5",
    ring: "ring-blue-500/10",
    iconColor: "text-blue-300",
  },
  {
    icon: Shield,
    name: "Çimento",
    color: "from-amber-400/20 to-amber-500/5",
    ring: "ring-amber-500/10",
    iconColor: "text-amber-300",
  },
  {
    icon: Beaker,
    name: "Gübre",
    color: "from-emerald-400/20 to-emerald-500/5",
    ring: "ring-emerald-500/10",
    iconColor: "text-emerald-300",
  },
] as const;

export function SectorsCovered() {
  return (
    <section className="relative bg-[#0D1B2A]">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-emerald-400 tracking-widest uppercase mb-3">
            CBAM Sektörleri
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
            CBAM Kapsamındaki Sektörler
          </h2>
          <p className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto">
            AB Sınırda Karbon Düzenleme Mekanizması kapsamında olan sektörler için
            uçtan uca çözüm.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4 stagger-children">
          {SECTORS.map((s) => (
            <div
              key={s.name}
              className={`group flex flex-col items-center gap-4 rounded-2xl bg-gradient-to-br ${s.color} p-10 ring-1 ${s.ring} transition-all duration-300 hover:scale-[1.03] hover:shadow-lg`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/[0.06] transition-transform duration-300 group-hover:scale-110">
                <s.icon className={`h-7 w-7 ${s.iconColor}`} />
              </div>
              <span className="text-lg font-semibold">{s.name}</span>
            </div>
          ))}
        </div>

        {/* CBAM dışı sektörler için aşağıdaki HospitalityPreview bölümüne köprü */}
        <p className="mt-10 text-center text-sm text-slate-400">
          CBAM kapsamı dışında mısınız?{" "}
          <a
            href="#hospitality"
            className="text-emerald-400 hover:text-emerald-300 underline-offset-4 hover:underline transition-colors"
          >
            Otelcilik, turizm ve perakende için sürdürülebilirlik modülü →
          </a>
        </p>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
