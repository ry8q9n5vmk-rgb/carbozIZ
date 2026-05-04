"use client";

import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { KeyRound, Trash2 } from "lucide-react";
import { apiDelete, ApiError } from "@/lib/client/api";
import type { ApiKey } from "./types";

/**
 * Mevcut API anahtarları tablosu — etiket, maskeli anahtar, son kullanım,
 * durum, iptal aksiyonu.
 *
 * Revoke confirm'den sonra apiDelete + SWR mutate ile cache yenilenir.
 */
export function ApiKeysList({
  keys,
  loading,
}: {
  keys: ApiKey[];
  loading: boolean;
}) {
  const { mutate } = useSWRConfig();

  const handleRevoke = async (id: string, keyName: string) => {
    if (
      !confirm(
        `"${keyName}" anahtarını iptal etmek istediğinize emin misiniz?\nBu ERP bağlantısını keser ve geri alınamaz.`
      )
    ) {
      return;
    }
    try {
      await apiDelete(`/api/api-keys/${id}`);
      await mutate("/api/api-keys");
      toast.success("Anahtar iptal edildi");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "İptal edilemedi");
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0F172A] overflow-hidden">
      <div className="flex items-center gap-2 p-4 border-b border-white/5">
        <KeyRound className="h-5 w-5 text-emerald-400" />
        <h3 className="text-white font-semibold">Anahtarlar</h3>
        <span className="ml-auto text-xs text-slate-500">
          {keys.length} toplam
        </span>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-400">Yükleniyor…</div>
      ) : keys.length === 0 ? (
        <div className="p-8 text-center text-gray-400 text-sm">
          Henüz anahtar oluşturmadınız.
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-white/5 hover:bg-transparent">
              <TableHead className="text-gray-400">Etiket</TableHead>
              <TableHead className="text-gray-400">Anahtar</TableHead>
              <TableHead className="text-gray-400">Son Kullanım</TableHead>
              <TableHead className="text-gray-400">Durum</TableHead>
              <TableHead className="w-20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.map((k) => (
              <TableRow key={k.id} className="border-white/5 hover:bg-white/[0.02]">
                <TableCell className="text-white">{k.name}</TableCell>
                <TableCell className="font-mono text-xs text-slate-400">
                  {k.maskedKey}
                </TableCell>
                <TableCell className="text-xs text-gray-400">
                  {k.lastUsedAt
                    ? new Date(k.lastUsedAt).toLocaleString("tr-TR")
                    : "Hiç kullanılmadı"}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      k.status === "ACTIVE"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-slate-500/15 text-slate-400 border-slate-500/30"
                    }
                  >
                    {k.status === "ACTIVE" ? "Aktif" : "İptal"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {k.status === "ACTIVE" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRevoke(k.id, k.name)}
                      className="h-8 w-8 text-gray-400 hover:text-red-400"
                      title="Anahtarı iptal et"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
