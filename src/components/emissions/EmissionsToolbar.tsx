"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Eye, Plus, UploadCloud } from "lucide-react";
import { CreateEmissionDialog } from "./CreateEmissionDialog";
import type { EmissionsFacility } from "./types";

/**
 * Sayfa başlığı + sağ üstteki aksiyon butonları (Toplu İçe Aktar, Yeni Kayıt).
 * Dialog state'ini içeride tutar; sayfa sadece "yazma yetkisi" + facilities
 * geçer.
 */
export function EmissionsToolbar({
  writable,
  facilities,
}: {
  writable: boolean;
  facilities: EmissionsFacility[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-white">Emisyon Kayıtları</h1>
        <p className="text-sm text-gray-400 sm:text-base">
          {writable
            ? "Aylık emisyon verilerinizi girin ve yönetin"
            : "Denetçi modu — kayıtlar salt okunur olarak gösteriliyor"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {!writable && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300">
            <Eye className="h-3.5 w-3.5" /> Salt okunur görünüm
          </div>
        )}

        {writable && (
          <>
            <Button
              asChild
              variant="outline"
              className="flex-1 sm:flex-none border-emerald-500/40 bg-emerald-500/5 text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200"
            >
              <Link href="/dashboard/emissions/import">
                <UploadCloud className="mr-2 h-4 w-4" /> Toplu İçe Aktar
              </Link>
            </Button>

            <Button
              onClick={() => setOpen(true)}
              className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700"
            >
              <Plus className="mr-2 h-4 w-4" /> Yeni Kayıt Ekle
            </Button>

            <CreateEmissionDialog
              open={open}
              onOpenChange={setOpen}
              facilities={facilities}
            />
          </>
        )}
      </div>
    </div>
  );
}
