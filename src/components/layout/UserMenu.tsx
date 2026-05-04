"use client";

import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Header sağ üst kullanıcı menüsü — avatar, profil özeti, "Profil & Ayarlar"
 * linki ve "Çıkış Yap" eylemi.
 */
export function UserMenu() {
  const router = useRouter();
  const { data: session } = useSession();

  const userName = session?.user?.name ?? "Kullanıcı";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-white/[0.04] transition-colors duration-200"
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-gradient-to-br from-blue-500/30 to-blue-600/20 text-xs font-semibold text-blue-300 ring-1 ring-blue-500/20">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-52 bg-[#0F172A]/95 backdrop-blur-xl border-white/[0.08]"
      >
        <div className="px-3 py-2">
          <p className="text-sm font-medium">{userName}</p>
          <p className="text-xs text-muted-foreground">
            {session?.user?.email ?? ""}
          </p>
        </div>
        <DropdownMenuSeparator className="bg-white/[0.06]" />
        <DropdownMenuItem
          className="gap-2 text-slate-300 focus:bg-white/[0.04] cursor-pointer"
          onClick={() => router.push("/dashboard/settings")}
        >
          <User className="h-4 w-4" />
          Profil & Ayarlar
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-white/[0.06]" />
        <DropdownMenuItem
          className="gap-2 text-red-400 focus:text-red-400 focus:bg-red-500/[0.06]"
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
