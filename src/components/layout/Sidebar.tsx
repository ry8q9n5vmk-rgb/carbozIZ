"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  Factory,
  Flame,
  FileText,
  Calculator,
  Settings,
  Menu,
  Brain,
  LifeBuoy,
  Crown,
  Lock,
  Eye,
} from "lucide-react";
import { getPlan } from "@/lib/plan";
import { ROLE_LABELS, type Role } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const navItems: {
  label: string;
  icon: typeof LayoutDashboard;
  href: string;
  requires?: "simulator" | "aiAnalysis";
}[] = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Tesisler", icon: Factory, href: "/dashboard/facilities" },
  { label: "Emisyonlar", icon: Flame, href: "/dashboard/emissions" },
  { label: "CBAM Raporu", icon: FileText, href: "/dashboard/cbam" },
  { label: "Simülatör", icon: Calculator, href: "/dashboard/simulator", requires: "simulator" },
  { label: "AI Analiz", icon: Brain, href: "/dashboard/analysis", requires: "aiAnalysis" },
  { label: "Destek", icon: LifeBuoy, href: "/contact" },
  { label: "Ayarlar", icon: Settings, href: "/dashboard/settings" },
];

function SidebarNav() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [planKey, setPlanKey] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data.data?.company?.plan) {
          setPlanKey(data.data.company.plan);
        }
      })
      .catch(() => {});
  }, [status]);

  const plan = getPlan(planKey);
  const userName = session?.user?.name ?? "Kullanıcı";
  const userRole = (session?.user?.role ?? "USER") as Role;
  const isAuditorUser = userRole === "AUDITOR";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0F172A] to-[#0B1222]">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-6 py-5">
        <Image src="/logo.png" alt="CarbonIZ" width={44} height={44} />
        <span className="font-[var(--font-brand)] text-xl font-extrabold text-white tracking-tight uppercase">
          Carbon<span className="text-emerald-400">IZ</span>
        </span>
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {navItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "text-emerald-400"
                  : "text-slate-400 hover:text-white"
              )}
            >
              {/* Active background */}
              {isActive && (
                <div className="absolute inset-0 rounded-xl bg-emerald-500/[0.08] ring-1 ring-emerald-500/20" />
              )}
              {/* Hover background */}
              {!isActive && (
                <div className="absolute inset-0 rounded-xl bg-white/0 transition-colors duration-200 group-hover:bg-white/[0.04]" />
              )}

              <item.icon className={cn(
                "relative h-[18px] w-[18px] shrink-0 transition-transform duration-200",
                !isActive && "group-hover:scale-110"
              )} />
              <span className="relative flex-1">{item.label}</span>

              {item.requires && !plan.features[item.requires] && (
                <Lock className="relative h-3 w-3 text-amber-400/80" />
              )}

              {/* Active indicator */}
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-emerald-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Plan badge */}
      <div className="mx-4 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
      <div className="px-4 pt-4">
        <Link
          href="/dashboard/settings"
          className={`flex items-center justify-between rounded-xl border p-2.5 transition-colors hover:bg-white/[0.04] ${plan.badgeColor}`}
        >
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4" />
            <span className="text-xs font-semibold">{plan.label} Plan</span>
          </div>
          <span className="text-[10px] opacity-70">Yönet →</span>
        </Link>
      </div>

      {/* Auditor mod göstergesi */}
      {isAuditorUser && (
        <div className="px-4 pt-3">
          <div className="flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/[0.08] px-3 py-2 text-xs font-medium text-sky-300">
            <Eye className="h-3.5 w-3.5 shrink-0" />
            <span>Denetçi Modu — Salt Okunur</span>
          </div>
        </div>
      )}

      {/* User section */}
      <div className="px-4 py-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.02] p-2.5 ring-1 ring-white/[0.04]">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/20">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col overflow-hidden">
            <span className="truncate text-sm font-medium text-white">
              {userName}
            </span>
            <span className="truncate text-[11px] text-slate-500">
              {ROLE_LABELS[userRole] ?? "Kullanıcı"} ·{" "}
              {session?.user?.companyName ?? "Firma"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="fixed inset-y-0 left-0 z-30 w-64 border-r border-white/[0.04]">
        <SidebarNav />
      </div>
    </aside>
  );
}

export function MobileSidebar() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden hover:bg-white/[0.04]">
          <Menu className="h-5 w-5 text-slate-300" />
          <span className="sr-only">Menü</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0 bg-[#0F172A] border-white/[0.06]">
        <SheetTitle className="sr-only">Gezinme Menüsü</SheetTitle>
        <SidebarNav />
      </SheetContent>
    </Sheet>
  );
}
