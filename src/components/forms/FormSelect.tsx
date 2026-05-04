"use client";

import { useFormContext } from "react-hook-form";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

/**
 * RHF context'ine bağlı `<select>` field. Native `<select>` kullanır —
 * shadcn `Select` komponenti Radix tabanlı olduğu için RHF ile değil
 * `Controller` üzerinden bağlanır; basit kullanım için native daha sade.
 *
 * Karmaşık combobox / arama / multi-select için ayrı bir `FormCombobox`
 * yazılabilir. Bu dosya 80% durumda yeter (sektör seçimi, ay/yıl, plan vb.).
 *
 *   <FormSelect name="sector" label="Sektör" options={[
 *     { value: "STEEL", label: "Çelik" },
 *     { value: "ALUMINUM", label: "Alüminyum" },
 *   ]} />
 *
 * Gruplama:
 *
 *   <FormSelect name="category" label="Kategori" groups={[
 *     { label: "Yakıt", options: [...] },
 *     { label: "Enerji", options: [...] },
 *   ]} />
 */

export interface FormSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectGroup {
  label: string;
  options: FormSelectOption[];
}

interface BaseProps {
  name: string;
  label?: string;
  description?: string;
  required?: boolean;
  /** Boş seçim için placeholder; verilirse en başa eklenir, value="" olur. */
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

type FlatProps = BaseProps & { options: FormSelectOption[]; groups?: never };
type GroupedProps = BaseProps & { groups: FormSelectGroup[]; options?: never };

export type FormSelectProps = FlatProps | GroupedProps;

export function FormSelect(props: FormSelectProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  const { name, label, description, required, placeholder, className, inputClassName } = props;
  const error = errors[name]?.message as string | undefined;
  const fieldId = `field-${name}`;

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <Label htmlFor={fieldId} className="text-sm font-medium text-slate-300">
          {label}
          {required && <span className="ml-1 text-red-400">*</span>}
        </Label>
      )}
      <select
        id={fieldId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-red-500/60 focus-visible:ring-red-500/40",
          inputClassName
        )}
        {...register(name)}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {"options" in props && props.options
          ? props.options.map((o) => (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ))
          : null}
        {"groups" in props && props.groups
          ? props.groups.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.options.map((o) => (
                  <option key={o.value} value={o.value} disabled={o.disabled}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            ))
          : null}
      </select>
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
