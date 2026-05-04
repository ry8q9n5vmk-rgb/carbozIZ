"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Image from "next/image";
import { CheckCircle2, Phone, Mail, Lock } from "lucide-react";

const SECTORS = [
  { value: "STEEL", label: "Çelik" },
  { value: "ALUMINUM", label: "Alüminyum" },
  { value: "CEMENT", label: "Çimento" },
  { value: "FERTILIZER", label: "Gübre" },
  { value: "ELECTRICITY", label: "Elektrik" },
  { value: "HYDROGEN", label: "Hidrojen" },
  { value: "OTHER", label: "Diğer" },
] as const;

const demoRequestSchema = z.object({
  name: z.string().min(2, "Ad en az 2 karakter olmalıdır."),
  companyName: z.string().min(2, "Şirket adı en az 2 karakter olmalıdır."),
  sector: z.string().min(1, "Lütfen bir sektör seçiniz."),
  email: z.string().email("Geçerli bir e-posta adresi giriniz."),
  phone: z.string().optional(),
  message: z.string().optional(),
});

type DemoRequestFormData = z.infer<typeof demoRequestSchema>;

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<DemoRequestFormData>({
    resolver: zodResolver(demoRequestSchema),
    defaultValues: {
      name: "",
      companyName: "",
      sector: "",
      email: "",
      phone: "",
      message: "",
    },
  });

  const onSubmit = async (data: DemoRequestFormData) => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.error || "Talebiniz iletilemedi.");
        return;
      }

      setSuccess(result.ticketId);
      reset();
    } catch {
      setError("Talebiniz iletilirken bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Sol Panel - Bilgi / Marka */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-[#0A1628]">
        <div>
          <Link href="/" className="flex items-center gap-3 mb-16">
            <Image src="/logo.png" alt="CarbonIZ" width={48} height={48} />
            <span className="font-[var(--font-brand)] text-2xl font-extrabold text-white tracking-tight uppercase">
              Carbon<span className="text-emerald-500">IZ</span>
            </span>
          </Link>

          <div className="space-y-6">
            <h1 className="text-4xl font-bold text-white leading-tight">
              Demo Talep Edin
            </h1>
            <p className="text-lg text-slate-400 max-w-md">
              CarbonIZ kurumsal bir CBAM uyum platformudur. Ekibimiz talebinizi
              değerlendirip size özel kurulum ve fiyatlandırma ile geri döner.
            </p>
          </div>

          <div className="mt-12 space-y-4">
            <div className="flex items-start gap-3">
              <div className="mt-1 h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-slate-300">Sektörünüze özel kurulum desteği</span>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-1 h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-slate-300">Veri güvenliği ve KVKK uyumu</span>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-1 h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-slate-300">Demo sonrası özel teklif</span>
            </div>
          </div>

          <div className="mt-12 grid gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <Phone className="h-4 w-4 text-emerald-400" />
              <span className="text-sm text-slate-300">+90 212 000 00 00</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <Mail className="h-4 w-4 text-blue-400" />
              <span className="text-sm text-slate-300">destek@carboniz.com</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-500">
          &copy; 2025 CarbonIZ. Tüm hakları saklıdır.
        </p>
      </div>

      {/* Sag Panel - Demo Form */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-8 bg-[#0A1628]">
        <div className="w-full max-w-md">
          {/* Mobil Logo */}
          <Link href="/" className="flex items-center gap-3 mb-8 lg:hidden">
            <Image src="/logo.png" alt="CarbonIZ" width={48} height={48} />
            <span className="font-[var(--font-brand)] text-2xl font-extrabold text-white tracking-tight uppercase">
              Carbon<span className="text-emerald-500">IZ</span>
            </span>
          </Link>

          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-xl text-white">Demo Talebi</CardTitle>
              <CardDescription className="text-slate-400">
                Bilgilerinizi bırakın, satış ekibimiz 24 saat içinde sizinle iletişime geçsin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {success ? (
                <div className="space-y-5">
                  <div className="flex flex-col items-center text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20 mb-4">
                      <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">Talebiniz alındı</h3>
                    <p className="mt-2 text-sm text-slate-400">
                      Talep numaranız: <span className="font-mono text-emerald-400">#{success}</span>
                    </p>
                    <p className="mt-3 text-sm text-slate-400">
                      Ekibimiz en kısa sürede sizinle iletişime geçecek. Acil durumlar için
                      <span className="text-white"> +90 212 000 00 00</span> numarasını arayabilirsiniz.
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setSuccess(null)}
                    className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Yeni Talep Oluştur
                  </Button>
                  <Link
                    href="/"
                    className="block text-center text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    Ana sayfaya dön
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  {error && (
                    <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-slate-300">
                      Ad Soyad
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Adınız Soyadınız"
                      className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="text-xs text-red-400">{errors.name.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="companyName" className="text-slate-300">
                      Şirket Adı
                    </Label>
                    <Input
                      id="companyName"
                      type="text"
                      placeholder="Şirketinizin adı"
                      className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                      {...register("companyName")}
                    />
                    {errors.companyName && (
                      <p className="text-xs text-red-400">{errors.companyName.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-slate-300">Sektör</Label>
                    <Controller
                      name="sector"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className="w-full border-slate-700 bg-slate-800/50 text-white data-placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20">
                            <SelectValue placeholder="Sektör seçiniz" />
                          </SelectTrigger>
                          <SelectContent className="border-slate-700 bg-slate-800">
                            {SECTORS.map((sector) => (
                              <SelectItem
                                key={sector.value}
                                value={sector.value}
                                className="text-slate-200 focus:bg-slate-700 focus:text-white"
                              >
                                {sector.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.sector && (
                      <p className="text-xs text-red-400">{errors.sector.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-slate-300">
                      İş E-postası
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="ornek@sirket.com"
                      className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="text-xs text-red-400">{errors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-slate-300">
                      Telefon <span className="text-slate-500">(opsiyonel)</span>
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+90 5xx xxx xx xx"
                      className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                      {...register("phone")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-slate-300">
                      Mesaj <span className="text-slate-500">(opsiyonel)</span>
                    </Label>
                    <Textarea
                      id="message"
                      rows={3}
                      placeholder="İhtiyacınızı kısaca yazın..."
                      className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                      {...register("message")}
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {isLoading ? "Gönderiliyor..." : "Demo Talebi Gönder"}
                  </Button>

                  <div className="flex items-start gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-slate-500">
                    <Lock className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <span>
                      CarbonIZ kurumsal bir platformdur. Kendi başına hesap açma kapalıdır;
                      hesabınız satış ekibi tarafından manuel olarak oluşturulur.
                    </span>
                  </div>
                </form>
              )}

              <div className="mt-6 text-center text-sm text-slate-400">
                Zaten hesabınız var mı?{" "}
                <Link
                  href="/login"
                  className="font-medium text-emerald-500 hover:text-emerald-400 transition-colors"
                >
                  Giriş Yap
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
