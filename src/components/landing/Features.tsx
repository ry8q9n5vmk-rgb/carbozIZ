import { BarChart3, Brain, Calculator, FileText } from "lucide-react";

/**
 * "Platform Özellikleri" bölümü — 4 ana feature kartı (4 kolon grid).
 */
const FEATURES = [
  {
    icon: BarChart3,
    title: "Emisyon Hesaplama",
    desc: "Tesis bazlı Scope 1 ve Scope 2 emisyonlarınızı Türkiye'ye özel faktörlerle otomatik hesaplayın.",
    color: "text-emerald-400",
    glow: "group-hover:shadow-emerald-500/10",
  },
  {
    icon: FileText,
    title: "CBAM Raporu",
    desc: "Çeyreklik CBAM raporlarını otomatik oluşturun ve AB standartlarına uygun formatta dışa aktarın.",
    color: "text-blue-400",
    glow: "group-hover:shadow-blue-500/10",
  },
  {
    icon: Calculator,
    title: "Maliyet Simülasyonu",
    desc: "Farklı senaryolarda CBAM maliyetlerinizi önceden hesaplayın ve bütçenizi planlayın.",
    color: "text-purple-400",
    glow: "group-hover:shadow-purple-500/10",
  },
  {
    icon: Brain,
    title: "AI Analiz",
    desc: "Yapay zeka destekli emisyon analizi, risk değerlendirmesi ve azaltım önerileri alın.",
    color: "text-amber-400",
    glow: "group-hover:shadow-amber-500/10",
  },
] as const;

export function Features() {
  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-blue-400 tracking-widest uppercase mb-3">
            Özellikler
          </p>
          <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
            Platform Özellikleri
          </h2>
          <p className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto">
            CBAM uyum sürecinizi uçtan uca yönetmenizi sağlayan araçlar.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className={`group premium-card p-7 ${f.glow} hover:shadow-2xl`}
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.04] ring-1 ring-white/[0.06] transition-all duration-300 group-hover:ring-white/[0.12] group-hover:bg-white/[0.06]">
                <f.icon
                  className={`h-5 w-5 ${f.color} transition-transform duration-300 group-hover:scale-110`}
                />
              </div>
              <h3 className="mb-2 text-lg font-semibold">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
