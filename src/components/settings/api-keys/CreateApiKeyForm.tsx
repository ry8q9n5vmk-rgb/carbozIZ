"use client";

import { z } from "zod";
import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { KeyRound, Plus } from "lucide-react";
import { Form } from "@/components/forms/Form";
import { FormField } from "@/components/forms/FormField";
import { FormSubmit } from "@/components/forms/FormSubmit";
import { FormRootError } from "@/components/forms/FormRootError";
import { apiPost } from "@/lib/client/api";
import type { CreatedApiKey } from "./types";

/**
 * Yeni API anahtarı oluşturma formu — Faz 6 `<Form>` + zod schema.
 *
 * Başarılı submit sonrası:
 *   • SWR cache'i (`/api/api-keys`) revalidate edilir → liste güncellenir
 *   • Plaintext `onCreated` callback'i ile parent'a iletilir → reveal banner
 *   • Form `resetOnSuccess` ile temizlenir
 */

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Etiket en az 2 karakter olmalı")
    .max(60, "Etiket en fazla 60 karakter olabilir"),
});

type Values = z.infer<typeof schema>;

export function CreateApiKeyForm({
  onCreated,
}: {
  onCreated: (key: CreatedApiKey) => void;
}) {
  const { mutate } = useSWRConfig();

  return (
    <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5">
      <div className="flex items-center gap-2 mb-4">
        <Plus className="h-5 w-5 text-emerald-400" />
        <h3 className="text-white font-semibold">Yeni API Anahtarı</h3>
      </div>

      <Form<Values>
        schema={schema}
        defaultValues={{ name: "" }}
        resetOnSuccess
        onSubmit={async (values) => {
          const created = await apiPost<CreatedApiKey>("/api/api-keys", {
            name: values.name,
          });
          await mutate("/api/api-keys");
          toast.success("API anahtarı oluşturuldu");
          onCreated(created);
        }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
      >
        <div className="md:col-span-2">
          <FormField
            name="name"
            label="Etiket"
            placeholder="Ör. SAP Prod · Netsis Fatura · Finans ERP"
            description="Anahtarı hangi sistemde kullandığınızı ayırt etmenize yarar."
            inputClassName="bg-[#1E293B] border-gray-600 text-white"
          />
        </div>
        <FormSubmit
          pendingText="Oluşturuluyor…"
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 w-full md:w-auto"
        >
          <KeyRound className="mr-2 h-4 w-4" /> Anahtarı Oluştur
        </FormSubmit>

        <div className="md:col-span-3">
          <FormRootError />
        </div>
      </Form>
    </div>
  );
}
