"use client";

import { useFormContext } from "react-hook-form";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/**
 * RHF context'ine bağlı, etiket + input + hata mesajı sarmalayıcısı.
 *
 *   <FormField name="email" label="E-posta" type="email" placeholder="..." />
 *
 * `<Form>` içinde `<FormProvider>` aktif olduğu için ekstra props geçmek
 * gerekmiyor. Hata mesajı RHF formState'ten otomatik okunur (Türkçe Zod
 * mesajları doğrudan ekrana basılır).
 *
 * `as="textarea"` ile çok satırlı input olur. Daha karmaşık input'lar (select,
 * date picker, dropzone) için ayrı `Form*` bileşenleri yazılabilir; bu dosya
 * 80% kullanılan basit text/number/email/password durumlarını kapsar.
 */

type CommonProps = {
  name: string;
  label?: string;
  description?: string;
  required?: boolean;
  className?: string;
  /** Input wrapper'ı için ek class. */
  inputClassName?: string;
};

type InputProps = CommonProps & {
  as?: "input";
  type?: "text" | "email" | "password" | "number" | "url" | "tel";
  placeholder?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  step?: string | number;
  min?: string | number;
  max?: string | number;
};

type TextareaProps = CommonProps & {
  as: "textarea";
  rows?: number;
  placeholder?: string;
  maxLength?: number;
};

export type FormFieldProps = InputProps | TextareaProps;

export function FormField(props: FormFieldProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  const { name, label, description, required, className, inputClassName } = props;
  const error = errors[name]?.message as string | undefined;
  const fieldId = `field-${name}`;

  // `valueAsNumber` — number input'ta string yerine sayı dönsün ki Zod
  // `z.number()` doğrulaması doğrudan geçsin.
  const isNumber = props.as !== "textarea" && props.type === "number";
  const registered = register(name, { valueAsNumber: isNumber });

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <Label htmlFor={fieldId} className="text-sm font-medium text-slate-300">
          {label}
          {required && <span className="ml-1 text-red-400">*</span>}
        </Label>
      )}
      {props.as === "textarea" ? (
        <Textarea
          id={fieldId}
          rows={props.rows ?? 3}
          placeholder={props.placeholder}
          maxLength={props.maxLength}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={cn(error && "border-red-500/60 focus-visible:ring-red-500/40", inputClassName)}
          {...registered}
        />
      ) : (
        <Input
          id={fieldId}
          type={props.type ?? "text"}
          placeholder={props.placeholder}
          autoComplete={props.autoComplete}
          inputMode={props.inputMode}
          step={props.step}
          min={props.min}
          max={props.max}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={cn(error && "border-red-500/60 focus-visible:ring-red-500/40", inputClassName)}
          {...registered}
        />
      )}
      {description && !error && (
        <p className="text-xs text-slate-500">{description}</p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="text-xs font-medium text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
