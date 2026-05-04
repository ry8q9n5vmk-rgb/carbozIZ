"use client";

import { Button } from "@/components/ui/button";
import { Send, Check, X, Undo2, Trash2 } from "lucide-react";
import {
  allowedTransitions,
  type EmissionStatus,
} from "@/lib/permissions";

/**
 * Tek bir emisyon kaydı satırının workflow ve sil butonları.
 *
 * Aksiyon mantığı (yetki + state machine) burada toplanmıştır; üst tablo
 * sadece state geçişi için callback'ler verir. Buton seti `allowedTransitions`
 * + role'e göre dinamik olarak filtrelenir.
 */
export function EmissionRowActions({
  recordId,
  currentStatus,
  role,
  writable,
  admin,
  onChangeStatus,
  onDelete,
}: {
  recordId: string;
  currentStatus: EmissionStatus;
  role: string | undefined;
  writable: boolean;
  admin: boolean;
  onChangeStatus: (id: string, status: EmissionStatus) => void;
  onDelete: (id: string) => void;
}) {
  const transitions = allowedTransitions(currentStatus, role);

  // Hiçbir aksiyon yapılamıyorsa: denetçi salt-okunur görünüm.
  const canDelete = writable && (currentStatus !== "VERIFIED" || admin);
  if (transitions.length === 0 && !canDelete) {
    return <span className="text-xs text-slate-500">—</span>;
  }

  return (
    <div className="flex items-center gap-1">
      {transitions.includes("PENDING") && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChangeStatus(recordId, "PENDING")}
          className="h-7 gap-1 text-xs text-yellow-300 hover:text-yellow-200 hover:bg-yellow-500/10"
          title="Onaya gönder"
        >
          <Send className="h-3 w-3" /> Gönder
        </Button>
      )}
      {transitions.includes("VERIFIED") && admin && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChangeStatus(recordId, "VERIFIED")}
          className="h-7 gap-1 text-xs text-emerald-300 hover:text-emerald-200 hover:bg-emerald-500/10"
          title="Onayla"
        >
          <Check className="h-3 w-3" /> Onayla
        </Button>
      )}
      {transitions.includes("REJECTED") && admin && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChangeStatus(recordId, "REJECTED")}
          className="h-7 gap-1 text-xs text-red-300 hover:text-red-200 hover:bg-red-500/10"
          title="Reddet"
        >
          <X className="h-3 w-3" /> Reddet
        </Button>
      )}
      {transitions.includes("DRAFT") && currentStatus !== "DRAFT" && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChangeStatus(recordId, "DRAFT")}
          className="h-7 gap-1 text-xs text-slate-300 hover:text-white hover:bg-white/5"
          title="Taslağa al"
        >
          <Undo2 className="h-3 w-3" /> Taslak
        </Button>
      )}
      {canDelete && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(recordId)}
          className="h-7 w-7 text-gray-400 hover:text-red-400"
          title="Sil"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
