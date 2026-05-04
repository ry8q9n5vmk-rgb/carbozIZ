/**
 * Form altyapısı — barrel export.
 *
 * `<Form>` zod-schema ile doğrulama yapar; alt bileşenler RHF context
 * üzerinden otomatik bağlanır. Tek satırlık import:
 *
 *   import { Form, FormField, FormSelect, FormSubmit, FormRootError }
 *     from "@/components/forms";
 *
 * Schema önerisi: form-spesifik zod schema'ları feature klasöründe (örn.
 * `src/components/cbam/CreateReportForm.tsx`) yan yana tutulur. Server-side
 * Zod schema'larıyla (lib/import/schema.ts) ortak tip kullanmak istersen
 * `z.infer<typeof shared>` üzerinden çekebilirsin.
 */

export { Form } from "./Form";
export { FormField, type FormFieldProps } from "./FormField";
export {
  FormSelect,
  type FormSelectOption,
  type FormSelectGroup,
  type FormSelectProps,
} from "./FormSelect";
export { FormSubmit } from "./FormSubmit";
export { FormRootError } from "./FormRootError";
