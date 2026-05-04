"use client";

import { useFormContext } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Form-seviye (root) hata mesajını gösteren banner. `<Form>` içindeki
 * `onSubmit` ApiError fırlattığında ve hatanın `extra.field` alanı yoksa
 * mesaj otomatik olarak `errors.root`'a yazılır — bu bileşen onu render eder.
 *
 *   <FormRootError />   ← genelde butonun hemen üstünde, formun en altında
 *
 * Field-level hatalar zaten ilgili `<FormField>` altında görünür; bu sadece
 * "API genel hatası" senaryosu için.
 */
export function FormRootError({ className }: { className?: string }) {
  const {
    formState: { errors },
  } = useFormContext();

  const message = errors.root?.message;
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300",
        className
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="leading-snug">{String(message)}</span>
    </div>
  );
}
