"use client";

import { useFormContext } from "react-hook-form";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * `<Form>` içinde otomatik olarak `isSubmitting` state'ini okuyan submit
 * butonu. Yüklenirken disable + spinner gösterir.
 *
 *   <FormSubmit>Kaydet</FormSubmit>
 *   <FormSubmit pendingText="Gönderiliyor...">Gönder</FormSubmit>
 *
 * `<Form>` dışında kullanılırsa (örn. RHF olmadan) hata fırlatır;
 * çağıran tarafında `<button type="submit">` kullanılmalı.
 */

interface FormSubmitProps extends Omit<ButtonProps, "type"> {
  /** Yüklenirken gösterilecek alternatif metin. Default: "Kaydediliyor..." */
  pendingText?: string;
  children: React.ReactNode;
}

export function FormSubmit({
  pendingText = "Kaydediliyor...",
  children,
  disabled,
  className,
  ...rest
}: FormSubmitProps) {
  const {
    formState: { isSubmitting },
  } = useFormContext();

  return (
    <Button
      type="submit"
      disabled={disabled || isSubmitting}
      className={cn("inline-flex items-center gap-2", className)}
      {...rest}
    >
      {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
      {isSubmitting ? pendingText : children}
    </Button>
  );
}
