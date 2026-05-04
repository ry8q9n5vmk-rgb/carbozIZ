"use client";

import { z } from "zod";
import { useSWRConfig } from "swr";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form } from "@/components/forms/Form";
import { FormField } from "@/components/forms/FormField";
import { FormSubmit } from "@/components/forms/FormSubmit";
import { FormRootError } from "@/components/forms/FormRootError";
import { SECTOR_LABELS } from "@/lib/labels/sectors";
import { isAdmin } from "@/lib/permissions";
import { apiPut } from "@/lib/client/api";
import type { SettingsCompany, SettingsUser } from "./types";

/**
 * Şirket Bilgileri tab'ı — admin form, kullanıcı (USER/AUDITOR) salt-okunur.
 *
 * Sektör alanı tüm rollerde read-only (DB'de değişmez sayılır). Diğer üç alan
 * (ad, şehir, taxId) admin için düzenlenebilir; backend zaten role kontrolü yapar.
 */

const schema = z.object({
  name: z.string().trim().min(1, "Şirket adı zorunlu"),
  city: z.string().trim().max(100).optional().default(""),
  taxId: z.string().trim().max(64).optional().default(""),
});

type Values = z.infer<typeof schema>;

export function CompanyInfoSection({
  user,
  company,
}: {
  user: SettingsUser | null;
  company: SettingsCompany | null;
}) {
  const { mutate } = useSWRConfig();
  const router = useRouter();
  const admin = isAdmin(user?.role);

  if (!company) {
    return (
      <Card className="bg-[#1E293B] border-gray-700">
        <CardContent className="py-8 text-center text-gray-400">
          Şirket kaydı bulunamadı.
        </CardContent>
      </Card>
    );
  }

  const sectorLabel = SECTOR_LABELS[company.sector] ?? company.sector;

  return (
    <Card className="bg-[#1E293B] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white">Şirket Bilgileri</CardTitle>
      </CardHeader>
      <CardContent>
        {!admin && (
          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-300 mb-4">
            Şirket bilgilerini yalnızca yönetici düzenleyebilir. Bu görünüm salt
            okunurdur.
          </div>
        )}

        {admin ? (
          <Form<Values>
            schema={schema}
            defaultValues={{
              name: company.name,
              city: company.city ?? "",
              taxId: company.taxId ?? "",
            }}
            onSubmit={async (values) => {
              await apiPut("/api/settings", { type: "company", ...values });
              await mutate("/api/settings");
              router.refresh();
              toast.success("Şirket bilgileri güncellendi");
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                name="name"
                label="Şirket Adı"
                inputClassName="bg-[#0F172A] border-gray-600 text-white"
              />

              {/* Sektör read-only — DB değişmez sayılır */}
              <div>
                <Label className="text-gray-400">Sektör</Label>
                <Input
                  value={sectorLabel}
                  disabled
                  className="bg-[#0F172A] border-gray-600 text-gray-400"
                />
              </div>

              <FormField
                name="city"
                label="Şehir"
                inputClassName="bg-[#0F172A] border-gray-600 text-white"
              />
              <FormField
                name="taxId"
                label="Vergi Numarası / EORI"
                inputClassName="bg-[#0F172A] border-gray-600 text-white font-mono"
              />
            </div>

            <FormRootError />

            <FormSubmit className="bg-emerald-600 hover:bg-emerald-700">
              Kaydet
            </FormSubmit>
          </Form>
        ) : (
          // Read-only fallback
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ReadOnlyField label="Şirket Adı" value={company.name} />
            <ReadOnlyField label="Sektör" value={sectorLabel} />
            <ReadOnlyField label="Şehir" value={company.city ?? "-"} />
            <ReadOnlyField label="Vergi Numarası / EORI" value={company.taxId ?? "-"} mono />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ReadOnlyField({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <Label className="text-gray-400">{label}</Label>
      <Input
        value={value}
        disabled
        className={`bg-[#0F172A] border-gray-600 text-gray-400 ${
          mono ? "font-mono" : ""
        }`}
      />
    </div>
  );
}
