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
import { apiPut } from "@/lib/client/api";
import type { SettingsUser } from "./types";

/**
 * Profil tab'ı — ad ve (opsiyonel) yeni şifre. Email read-only.
 * Boş şifre alanı: "değiştirme" anlamına gelir → server `password: undefined`
 * görünce şifreyi değiştirmez.
 */

const schema = z
  .object({
    name: z.string().trim().min(1, "Ad zorunlu"),
    password: z
      .string()
      .optional()
      .default("")
      .refine((v) => !v || v.length >= 8, {
        message: "Yeni şifre en az 8 karakter olmalı",
      }),
  });

type Values = z.infer<typeof schema>;

export function ProfileSection({ user }: { user: SettingsUser | null }) {
  const { mutate } = useSWRConfig();
  const router = useRouter();

  if (!user) {
    return (
      <Card className="bg-[#1E293B] border-gray-700">
        <CardContent className="py-8 text-center text-gray-400">
          Kullanıcı bilgisi yüklenemedi.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[#1E293B] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white">Profil Bilgileri</CardTitle>
      </CardHeader>
      <CardContent>
        <Form<Values>
          schema={schema}
          defaultValues={{ name: user.name, password: "" }}
          onSubmit={async (values) => {
            await apiPut("/api/settings", {
              type: "profile",
              name: values.name,
              password: values.password ? values.password : undefined,
            });
            await mutate("/api/settings");
            router.refresh();
            toast.success("Profil güncellendi");
          }}
          resetOnSuccess={true}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              name="name"
              label="Ad Soyad"
              inputClassName="bg-[#0F172A] border-gray-600 text-white"
            />
            {/* Email read-only — değiştirilemez (auth identity'si) */}
            <div>
              <Label className="text-gray-400">Email</Label>
              <Input
                value={user.email}
                disabled
                className="bg-[#0F172A] border-gray-600 text-gray-400"
              />
            </div>
            <FormField
              name="password"
              type="password"
              label="Yeni Şifre (boş bırakılırsa değişmez)"
              placeholder="••••••••"
              autoComplete="new-password"
              inputClassName="bg-[#0F172A] border-gray-600 text-white"
            />
          </div>

          <FormRootError />

          <FormSubmit className="bg-emerald-600 hover:bg-emerald-700">
            Kaydet
          </FormSubmit>
        </Form>
      </CardContent>
    </Card>
  );
}
