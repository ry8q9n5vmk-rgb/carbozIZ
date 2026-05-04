"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { MobileSidebar } from "./Sidebar";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { UserMenu } from "./UserMenu";

/**
 * Dashboard header'ı — page title + mobile sidebar trigger + bildirimler +
 * kullanıcı menüsü.
 *
 * Veri/iş mantığı yok; sadece composition. Bildirim ve kullanıcı menüsü
 * kendi component'lerinde kapsanmıştır.
 */

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/facilities": "Tesisler",
  "/dashboard/emissions": "Emisyonlar",
  "/dashboard/cbam": "CBAM Raporu",
  "/dashboard/simulator": "Simülatör",
  "/dashboard/analysis": "AI Analiz",
  "/dashboard/settings": "Ayarlar",
  "/contact": "Destek",
};

export function Header() {
  const pathname = usePathname();
  const { status } = useSession();
  const pageTitle = PAGE_TITLES[pathname] ?? "Dashboard";

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-white/[0.04] bg-[#0A1628]/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <MobileSidebar />
        <h1 className="text-sm font-semibold text-white tracking-tight">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-1.5">
        <NotificationsDropdown enabled={status === "authenticated"} />
        <UserMenu />
      </div>
    </header>
  );
}
