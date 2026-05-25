import Link from "next/link";
import { ArrowRight, LayoutDashboard } from "lucide-react";

/**
 * Hero bölümü — gradient arka plan + ana başlık + auth-aware CTA.
 */
export function Hero({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="relative overflow-hidden">
      {/* Ambient background effects */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full bg-emerald-500/[0.07] blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full bg-blue-500/[0.05] blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-emerald-500/[0.03] blur-[150px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:py-40">
        <div className="text-center">
          <h1
            className="animate-fade-in-up text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl"
            style={{ animationDelay: "0.1s" }}
          >
            Türkiye&apos;nin{" "}
            <span className="relative">
              <span className="bg-gradient-to-r from-emerald-400 via-emerald-300 to-blue-400 bg-clip-text text-transparent animate-gradient">
                CBAM
              </span>
            </span>
            <br className="hidden sm:block" />
            Platformu
          </h1>

          <p
            className="animate-fade-in-up mx-auto mt-6 max-w-2xl text-lg text-slate-400/90 sm:text-xl leading-relaxed"
            style={{ animationDelay: "0.2s" }}
          >
            Karbon emisyonlarınızı hesaplayın, AB CBAM uyumunu yönetin ve
            sürdürülebilirlik raporlarınızı otomatikleştirin —{" "}
            <span className="text-slate-300">çelikten otelciliğe tek platform.</span>
          </p>

          <div
            className="animate-fade-in-up mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center"
            style={{ animationDelay: "0.3s" }}
          >
            {isAuthed ? (
              <Link
                href="/dashboard"
                className="glow-button group flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-base font-semibold hover:bg-emerald-500 transition-all duration-300"
              >
                <LayoutDashboard className="h-4 w-4" />
                Kontrol Paneline Git
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="glow-button group flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-base font-semibold hover:bg-emerald-500 transition-all duration-300"
                >
                  Demo Talep Et
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/contact"
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-7 py-3.5 text-base font-medium text-slate-300 backdrop-blur-sm hover:bg-white/[0.06] hover:border-white/20 transition-all duration-300"
                >
                  Satış Ekibiyle Konuş
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Divider gradient */}
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
    </section>
  );
}
