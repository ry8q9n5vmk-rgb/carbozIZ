"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Inbox,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApi } from "@/lib/client/use-api";

/**
 * Header'daki çan ikonu + dropdown'u.
 *
 * Bildirimler `/api/notifications` GET'inden SWR cache ile çekilir; dropdown
 * her açıldığında `refresh()` ile zorla yeniden alınır (bildirim güncel kalsın).
 *
 * "Dismissed" set'i client-tarafında tutulur — kullanıcı bildirime tıkladığında
 * o id liste dışına alınır. Sayfa yenilenince tekrar görünebilir (server
 * tarafında "okundu" konsepti yok; bu kasıtlı bir UX seçimi).
 */

type NotificationType = "warning" | "info" | "success" | "danger";

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string;
  createdAt: string;
}

interface NotificationsResponse {
  notifications: Notification[];
  count: number;
}

const typeStyles: Record<
  NotificationType,
  { icon: typeof Bell; color: string; bg: string; ring: string }
> = {
  warning: {
    icon: AlertTriangle,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20",
  },
  info: {
    icon: Info,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    ring: "ring-blue-500/20",
  },
  success: {
    icon: CheckCircle2,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/20",
  },
  danger: {
    icon: AlertOctagon,
    color: "text-red-400",
    bg: "bg-red-500/10",
    ring: "ring-red-500/20",
  },
};

function formatRelativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "az önce";
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} sa önce`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} gün önce`;
  return new Date(iso).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
  });
}

export function NotificationsDropdown({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const { data, isLoading, refresh } = useApi<NotificationsResponse>(
    enabled ? "/api/notifications" : null
  );

  const allNotifications = data?.notifications ?? [];
  const visible = allNotifications.filter((n) => !dismissedIds.has(n.id));
  const unreadCount = visible.length;

  const handleNotificationClick = (n: Notification) => {
    setDismissedIds((prev) => new Set(prev).add(n.id));
    router.push(n.href);
  };

  const handleClearAll = () => {
    setDismissedIds(new Set(allNotifications.map((n) => n.id)));
  };

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        // Açılışta arka planda yenile — bildirim sıralı kalsın.
        if (open) refresh();
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-slate-400 hover:text-white hover:bg-white/[0.04] transition-colors duration-200"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#0A1628]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[360px] max-w-[calc(100vw-2rem)] bg-[#0F172A]/95 backdrop-blur-xl border-white/[0.08] p-0"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
          <div>
            <p className="text-sm font-semibold text-white">Bildirimler</p>
            <p className="text-[11px] text-slate-500">
              {unreadCount > 0
                ? `${unreadCount} yeni bildirim`
                : "Yeni bildirim yok"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleClearAll}
              className="text-[11px] text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Tümünü temizle
            </button>
          )}
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {isLoading && visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-500">
              <div className="h-6 w-6 rounded-full border-2 border-slate-700 border-t-emerald-400 animate-spin" />
              <p className="mt-2 text-xs">Yükleniyor...</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-500">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] mb-3">
                <Inbox className="h-5 w-5 opacity-50" />
              </div>
              <p className="text-sm">Tüm bildirimler okundu</p>
              <p className="text-[11px] mt-1">Yeni bir şey yok</p>
            </div>
          ) : (
            <div className="py-1">
              {visible.map((n) => {
                const style = typeStyles[n.type];
                const Icon = style.icon;
                return (
                  <button
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-white/[0.04]"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.bg} ring-1 ${style.ring}`}
                    >
                      <Icon className={`h-4 w-4 ${style.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-slate-600 mt-1">
                        {formatRelativeTime(n.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-white/[0.06] px-4 py-2.5">
          <Link
            href="/dashboard"
            className="block text-center text-xs text-slate-400 hover:text-white transition-colors"
          >
            Kontrol paneline git
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
