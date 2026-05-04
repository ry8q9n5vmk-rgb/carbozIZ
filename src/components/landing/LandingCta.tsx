import Link from "next/link";
import { ArrowRight, LayoutDashboard } from "lucide-react";

/**
 * Footer üstü son CTA — auth-aware. Authed kullanıcı dashboard'a; ziyaretçi
 * register'a yönlendirilir.
 */
export function LandingCta({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[600px] rounded-full bg-emerald-500/[0.06] blur-[120px]" />
      </div>
      <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
        <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
          {isAuthed
            ? "CBAM Yolculuğunuza Devam Edin"
            : "CBAM Uyumuna Bugün Başlayın"}
        </h2>
        <p className="mt-4 text-lg text-slate-400">
          {isAuthed
            ? "Tesislerinizi yönetin, raporlarınızı oluşturun."
            : "Demo talep edin, ekibimiz size özel kurulum yapsın."}
        </p>
        <div className="mt-10">
          <Link
            href={isAuthed ? "/dashboard" : "/register"}
            className="glow-button group inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-8 py-4 text-base font-semibold hover:bg-emerald-500 transition-all duration-300"
          >
            {isAuthed ? (
              <>
                <LayoutDashboard className="h-4 w-4" />
                Kontrol Paneline Git
              </>
            ) : (
              "Demo Talep Et"
            )}
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
