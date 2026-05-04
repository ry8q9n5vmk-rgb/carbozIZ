"use client";

import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShieldCheck, Send } from "lucide-react";
import { Form } from "@/components/forms/Form";
import { FormField } from "@/components/forms/FormField";
import { FormSubmit } from "@/components/forms/FormSubmit";
import { FormRootError } from "@/components/forms/FormRootError";

/**
 * Kart üzerinden "Submit" akışı: Kesin Dönem (>=2026) raporlarında
 * doğrulayıcı bilgisi DB'de yoksa, submit'ten önce küçük bir dialog ile
 * verifierId + verifierStatement toplanır.
 *
 * Sade form — Faz 6 `<Form>` wrapper'ı + zod schema + tek submit butonu.
 * `onSubmit` API çağrısını yapan parent (CbamReportCard) tarafından geçilir.
 */

const schema = z.object({
  verifierId: z.string().trim().min(1, "Doğrulayıcı ID zorunlu"),
  verifierStatement: z.string().trim().min(1, "Doğrulayıcı beyanı zorunlu"),
});

export type VerifierFormValues = z.infer<typeof schema>;

export function SubmitVerifierDialog({
  open,
  onOpenChange,
  defaultValues,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultValues?: Partial<VerifierFormValues>;
  /** Form değerlerini API'ye yollayan fonksiyon. Hata fırlatırsa Form root error'a yazar. */
  onSubmit: (values: VerifierFormValues) => Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0B1220] border-white/[0.06]">
        <DialogHeader>
          <DialogTitle className="text-white">
            Kesin Dönem Raporu — Doğrulayıcı Bilgisi
          </DialogTitle>
        </DialogHeader>
        <Form<VerifierFormValues>
          schema={schema}
          defaultValues={{
            verifierId: defaultValues?.verifierId ?? "",
            verifierStatement: defaultValues?.verifierStatement ?? "",
          }}
          onSubmit={async (values) => {
            await onSubmit(values);
          }}
          className="space-y-4"
        >
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              2026 ve sonrası Kesin Dönem raporları için akredite bir
              doğrulayıcının kimliği ve beyanı zorunludur. Bu bilgiler XML&apos;e{" "}
              <code className="mx-1">
                &lt;VerifiedByAccreditedVerifier&gt;true&lt;/&gt;
              </code>{" "}
              olarak yansır.
            </span>
          </div>

          <FormField
            name="verifierId"
            label="Doğrulayıcı ID (Accredited Verifier ID)"
            placeholder="Örn: DE-V-0001"
            inputClassName="bg-[#0F172A] border-white/10 text-white"
          />
          <FormField
            name="verifierStatement"
            as="textarea"
            rows={4}
            label="Doğrulayıcı Beyanı"
            placeholder="Akredite doğrulayıcı tarafından imzalanmış beyan metni"
            inputClassName="bg-[#0F172A] border-white/10 text-white text-sm"
          />

          <FormRootError />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-md border border-white/10 bg-transparent px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Vazgeç
            </button>
            <FormSubmit
              pendingText="Gönderiliyor…"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Send className="mr-2 h-3.5 w-3.5" />
              Nihai Raporu Gönder
            </FormSubmit>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
