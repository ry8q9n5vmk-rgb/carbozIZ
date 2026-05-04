import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard } from "lucide-react";
import { SignOutButton } from "@/components/landing/SignOutButton";

/**
 * Landing sayfası sticky header'ı — auth durumuna göre farklı CTA'lar.
 * Auth-aware olduğundan parent'tan `isAuthed` flag'ini alır (server tarafında çözülür).
 */
export function LandingHeader({ isAuthed }: { isAuthed: boolean }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0A1628]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="CarbonIZ" width={44} height={44} />
          <span className="font-[var(--font-brand)] text-xl font-extrabold tracking-tight uppercase">
            Carbon<span className="text-emerald-400">IZ</span>
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/contact"
            className="hidden sm:inline text-sm text-slate-400 hover:text-white transition-colors duration-200"
          >
            İletişim
          </Link>
          {isAuthed ? (
            <>
              <Link
                href="/dashboard"
                className="glow-button flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium hover:bg-emerald-500 transition-colors duration-200 sm:px-4"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Kontrol Paneli</span>
                <span className="sm:hidden">Panel</span>
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm text-slate-400 hover:text-white transition-colors duration-200"
              >
                Giriş
              </Link>
              <Link
                href="/register"
                className="glow-button rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium hover:bg-emerald-500 transition-colors duration-200 sm:px-4"
              >
                <span className="hidden sm:inline">Demo Talep Et</span>
                <span className="sm:hidden">Demo</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
