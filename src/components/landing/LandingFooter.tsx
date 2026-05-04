import Link from "next/link";
import Image from "next/image";

/**
 * Landing footer — logo + yasal linkler + copyright.
 */
export function LandingFooter() {
  return (
    <footer className="border-t border-white/5 bg-[#060E1A]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="CarbonIZ" width={36} height={36} />
            <span className="font-[var(--font-brand)] text-base font-extrabold tracking-tight uppercase">
              Carbon<span className="text-emerald-400">IZ</span>
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <Link
              href="/#security"
              className="hover:text-white transition-colors"
            >
              Gizlilik Politikası
            </Link>
            <Link
              href="/#security"
              className="hover:text-white transition-colors"
            >
              Veri Güvenliği
            </Link>
            <Link href="/contact" className="hover:text-white transition-colors">
              İletişim
            </Link>
          </div>
          <p className="text-sm text-slate-600">
            &copy; 2026 CarbonIZ. Tüm hakları saklıdır.
          </p>
        </div>
      </div>
    </footer>
  );
}
