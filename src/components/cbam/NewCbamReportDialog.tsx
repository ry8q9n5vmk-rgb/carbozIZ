"use client";

import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSWRConfig } from "swr";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Loader2, Send, ShieldCheck } from "lucide-react";
import { FormField } from "@/components/forms/FormField";
import { FormSelect } from "@/components/forms/FormSelect";
import { FormRootError } from "@/components/forms/FormRootError";
import { DEFAULT_ETS_PRICE } from "@/lib/constants";
import { validateEori } from "@/lib/eori";
import { apiPost, ApiError } from "@/lib/client/api";
import { EoriStatusBanner } from "./EoriStatusBanner";

/**
 * Yeni CBAM raporu oluşturma diyaloğu.
 *
 * Form karmaşıklığı:
 *   • Yıl 2026+ ise Quarter alanı KAPATILIR (yıllık beyanname)
 *   • Quarter zorunlu/opsiyonel oluşu year'a bağlı (cross-field validation)
 *   • İki ayrı submit modu: "Taslak Kaydet" (DRAFT) / "Nihai Raporu Oluştur" (SUBMITTED)
 *   • SUBMITTED + isAnnual ise verifier alanları zorunlu
 *
 * Faz 6 `<Form>` wrapper tek-eylem submit varsayar; burada iki ayrı buton
 * iki ayrı status değeriyle aynı handler'ı çağırıyor → bu yüzden `useForm`'u
 * doğrudan kullanıp `<FormProvider>` ile sarmalıyoruz. `<FormField>` /
 * `<FormSelect>` / `<FormRootError>` yine context'ten besleniyor.
 */

// Yıl < 2026 ise quarter zorunlu (min 1 ile sağlanır). Yıl >= 2026 ise
// quarter UI'da gizli; submit handler bu değeri payload'a koymaz.
const schema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  quarter: z.coerce.number().int().min(1).max(4),
  euEtsPrice: z.coerce.number().positive(),
  verifierId: z.string().trim().optional().default(""),
  verifierStatement: z.string().trim().optional().default(""),
});

type NewReportValues = z.input<typeof schema>;

export function NewCbamReportDialog({
  open,
  onOpenChange,
  companyTaxId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyTaxId: string | null;
}) {
  const { mutate } = useSWRConfig();
  const router = useRouter();
  const eoriCheck = validateEori(companyTaxId);

  const methods = useForm<NewReportValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      year: new Date().getFullYear(),
      quarter: Math.ceil((new Date().getMonth() + 1) / 3),
      euEtsPrice: DEFAULT_ETS_PRICE,
      verifierId: "",
      verifierStatement: "",
    },
  });

  const yearWatched = methods.watch("year");
  const yearNum = Number(yearWatched) || 0;
  const isAnnual = yearNum >= 2026;

  const submitWith = (status: "DRAFT" | "SUBMITTED") =>
    methods.handleSubmit(async (values) => {
      methods.clearErrors("root");

      // Client-side EORI guard (backend kesin otoritedir).
      if (!eoriCheck.valid) {
        methods.setError("root", {
          message: `Geçersiz EORI: ${eoriCheck.error ?? ""}. Ayarlar → Şirket Bilgileri'nden düzeltin.`,
        });
        return;
      }
      // SUBMITTED + Annual: verifier alanları zorunlu
      if (status === "SUBMITTED" && isAnnual) {
        if (!values.verifierId?.trim() || !values.verifierStatement?.trim()) {
          methods.setError("root", {
            message:
              "SUBMITTED için Denetçi ID ve Denetçi Beyanı zorunludur (2026+ Kesin Dönem).",
          });
          return;
        }
      }

      try {
        const payload: Record<string, unknown> = {
          year: values.year,
          euEtsPrice: values.euEtsPrice,
          status,
          verifierId: values.verifierId?.trim() || undefined,
          verifierStatement: values.verifierStatement?.trim() || undefined,
        };
        if (!isAnnual) payload.quarter = values.quarter;

        await apiPost("/api/cbam", payload);

        toast.success(
          status === "SUBMITTED"
            ? "Rapor oluşturuldu ve gönderildi (SUBMITTED)"
            : "Rapor taslak olarak kaydedildi (DRAFT)"
        );

        await mutate("/api/cbam");
        router.refresh();
        methods.reset();
        onOpenChange(false);
      } catch (err) {
        const message =
          err instanceof ApiError ? err.message : "Bağlantı hatası";
        methods.setError("root", { message });
      }
    });

  const submitting = methods.formState.isSubmitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1E293B] border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle>Yeni CBAM Raporu</DialogTitle>
        </DialogHeader>
        <FormProvider {...methods}>
          <div className="space-y-4">
            <div className={isAnnual ? "" : "grid grid-cols-2 gap-4"}>
              <FormField
                name="year"
                label="Yıl"
                type="number"
                inputClassName="bg-[#0F172A] border-gray-600 text-white"
              />
              {!isAnnual && (
                <FormSelect
                  name="quarter"
                  label="Çeyrek"
                  options={[
                    { value: "1", label: "Q1 (Ocak-Mart)" },
                    { value: "2", label: "Q2 (Nisan-Haziran)" },
                    { value: "3", label: "Q3 (Temmuz-Eylül)" },
                    { value: "4", label: "Q4 (Ekim-Aralık)" },
                  ]}
                  inputClassName="bg-[#0F172A] border-gray-600 text-white"
                />
              )}
            </div>

            <FormField
              name="euEtsPrice"
              label="AB ETS Fiyatı (EUR/ton)"
              type="number"
              step="0.01"
              inputClassName="bg-[#0F172A] border-gray-600 text-white"
            />

            <div
              className={`p-3 rounded-lg text-sm ${
                isAnnual
                  ? "bg-blue-500/[0.06] border border-blue-500/20 text-blue-200"
                  : "bg-[#0F172A] text-gray-400"
              }`}
            >
              {isAnnual ? (
                <>
                  <strong className="text-blue-300">
                    Yıllık Beyanname (Kesin Dönem):
                  </strong>{" "}
                  AB CBAM Regülasyonu gereği 2026 itibarıyla çeyreklik raporlama
                  sona ermiştir. Bu rapor seçilen yılın{" "}
                  <strong>12 ayını</strong> kapsayacak şekilde tüm tesislerin
                  Scope 1, Scope 2 ve Scope 3 (gömülü) emisyonlarının genel
                  toplamıyla hesaplanır.
                </>
              ) : (
                "Rapor, seçilen çeyreklik dönemdeki tüm tesislerin emisyon kayıtlarını toplayarak tahmini CBAM maliyetini hesaplayacaktır."
              )}
            </div>

            <EoriStatusBanner taxId={companyTaxId} result={eoriCheck} />

            {isAnnual && (
              <div className="rounded-lg border border-white/10 bg-[#0F172A] p-3 space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span className="font-semibold">
                    Akredite Doğrulayıcı Bilgileri
                  </span>
                  <span className="text-[10px] text-slate-500">
                    (SUBMITTED için zorunlu)
                  </span>
                </div>
                <FormField
                  name="verifierId"
                  label="Denetçi ID (VerifierId)"
                  placeholder="Örn: TR-ACC-2026-0123"
                  inputClassName="bg-[#1E293B] border-gray-600 text-white font-mono text-sm"
                />
                <FormField
                  name="verifierStatement"
                  as="textarea"
                  rows={2}
                  label="Denetçi Beyanı (VerifierStatement)"
                  placeholder="Akredite verifier tarafından imzalanmış doğrulama referansı veya açıklama"
                  inputClassName="bg-[#1E293B] border-gray-600 text-white text-sm"
                />
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Bu alanlar boş bırakılırsa XML&apos;de{" "}
                  <code>VerifiedByAccreditedVerifier</code> değeri{" "}
                  <strong>false</strong>; doldurulursa <strong>true</strong>{" "}
                  olarak üretilir.
                </p>
              </div>
            )}

            <FormRootError />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={submitWith("DRAFT")}
                disabled={submitting || !eoriCheck.valid}
                className="border-gray-600 text-slate-200 hover:bg-white/5 hover:text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Kaydediliyor…
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Taslak Olarak Kaydet
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={submitWith("SUBMITTED")}
                disabled={submitting || !eoriCheck.valid}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Gönderiliyor…
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Nihai Raporu Oluştur (Submit)
                  </>
                )}
              </Button>
            </div>
          </div>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
