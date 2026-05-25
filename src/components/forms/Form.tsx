"use client";

import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type Resolver,
  type SubmitHandler,
  type UseFormProps,
  type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ZodType } from "zod";
import { ApiError } from "@/lib/client/api";

/**
 * Zod-doğrulanmış form sarmalayıcısı.
 *
 * Mevcut sayfalarda her form ham `useState` ile tutuluyor + manuel
 * `if (!email) toast.error(...)` kontrolleri yapılıyor. Bu sarmalayıcıyla:
 *
 *   1. Schema'yı bir kez tanımlarsın (zod) → tipler otomatik türetilir.
 *   2. `<Form>` ile bağlarsın.
 *   3. Field-level hata API'den geliyorsa (ApiError.extra.field) hook
 *      otomatik form alanına işler.
 *
 * Kullanım:
 *
 *   const schema = z.object({
 *     email: z.string().email(),
 *     name: z.string().min(2),
 *   });
 *   type Values = z.infer<typeof schema>;
 *
 *   <Form<Values>
 *     schema={schema}
 *     defaultValues={{ email: "", name: "" }}
 *     onSubmit={async (v) => { await apiPost("/api/users", v); }}
 *   >
 *     <FormField name="email" label="E-posta" />
 *     <FormField name="name" label="Ad" />
 *     <FormRootError />
 *     <FormSubmit>Kaydet</FormSubmit>
 *   </Form>
 *
 * Server-side hata yönetimi: `onSubmit` `ApiError` fırlatırsa:
 *   - `extra.field` varsa o alana `setError` çağrılır
 *   - aksi halde `errors.root`'a yazılır (`<FormRootError />` gösterir)
 *
 * Tip notu: `TFieldValues` jeneriği Zod schema input tipiyle eşleşmeli.
 * Çağıran `<Form<MyValues> ...>` şeklinde explicit verir veya `defaultValues`
 * üzerinden TS otomatik infer eder.
 *
 * KRİTİK NOT — RHF v7 formState proxy'si: `methods.formState`'i SPREAD
 * ETMEYİN. RHF v7'de formState bir proxy'dir; spread'lemek `errors`, `isDirty`
 * vb. getter'ları boşa düşürür → `FormField`'da `errors[name]` patlar. Bu
 * yüzden `enrichedMethods` katmanı kaldırıldı; RHF zaten async `onSubmit`'i
 * otomatik track ederek `formState.isSubmitting`'i set ediyor.
 */

interface FormProps<TFieldValues extends FieldValues> {
  schema: ZodType<TFieldValues> | ZodType<unknown>;
  defaultValues?: DefaultValues<TFieldValues>;
  onSubmit: SubmitHandler<TFieldValues>;
  children:
    | React.ReactNode
    | ((methods: UseFormReturn<TFieldValues>) => React.ReactNode);
  className?: string;
  formProps?: Omit<UseFormProps<TFieldValues>, "defaultValues" | "resolver">;
  /** Başarılı submit'ten sonra formu sıfırla. Default: false. */
  resetOnSuccess?: boolean;
}

export function Form<TFieldValues extends FieldValues>({
  schema,
  defaultValues,
  onSubmit,
  children,
  className,
  formProps,
  resetOnSuccess = false,
}: FormProps<TFieldValues>) {
  // Zod 4 + RHF arasındaki tip gerginliğini tek bir cast ile çözüyoruz;
  // çağıran taraf TFieldValues'i schema ile uyumlu vermek zorunda.
  const resolver = zodResolver(schema as never) as unknown as Resolver<TFieldValues>;

  const methods = useForm<TFieldValues>({
    resolver,
    defaultValues,
    ...formProps,
  });

  const handleSubmit = methods.handleSubmit(async (values) => {
    // RHF async onValid'i otomatik track eder → isSubmitting true olur.
    methods.clearErrors("root");
    try {
      await onSubmit(values);
      if (resetOnSuccess) methods.reset();
    } catch (err) {
      if (err instanceof ApiError) {
        const field = typeof err.extra.field === "string" ? err.extra.field : null;
        if (field) {
          methods.setError(field as never, { message: err.message });
        } else {
          methods.setError("root", { message: err.message });
        }
      } else {
        methods.setError("root", {
          message: err instanceof Error ? err.message : "Beklenmeyen hata",
        });
      }
    }
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit} className={className} noValidate>
        {typeof children === "function" ? children(methods) : children}
      </form>
    </FormProvider>
  );
}
