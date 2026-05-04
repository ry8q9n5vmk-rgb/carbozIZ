"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const loginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi giriniz."),
  password: z.string().min(6, "Şifre en az 6 karakter olmalıdır."),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        setError("E-posta veya şifre hatalı.");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Giriş sırasında bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Sol Panel - Bilgi / Marka */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-[#0A1628]">
        <div>
          <div className="flex items-center gap-3 mb-16">
            <Image src="/logo.png" alt="CarbonIZ" width={48} height={48} />
            <span className="font-[var(--font-brand)] text-2xl font-extrabold text-white tracking-tight uppercase">
              Carbon<span className="text-emerald-500">IZ</span>
            </span>
          </div>

          <div className="space-y-6">
            <h1 className="text-4xl font-bold text-white leading-tight">
              CBAM Uyumluluk Platformu
            </h1>
            <p className="text-lg text-slate-400 max-w-md">
              AB Sınırda Karbon Düzenleme Mekanizması raporlama
              yükümlülüklerinizi kolayca yönetin.
            </p>
          </div>

          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-slate-300">Emisyon takibi ve raporlama</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-slate-300">CBAM maliyet analizi</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-slate-300">Otomatik rapor oluşturma</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-500">
          &copy; 2026 CarbonIZ. Tüm hakları saklıdır.
        </p>
      </div>

      {/* Sag Panel - Giriş Formu */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-8 bg-[#0A1628]">
        <div className="w-full max-w-md">
          {/* Mobil Logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <Image src="/logo.png" alt="CarbonIZ" width={48} height={48} />
            <span className="font-[var(--font-brand)] text-2xl font-extrabold text-white tracking-tight uppercase">
              Carbon<span className="text-emerald-500">IZ</span>
            </span>
          </div>

          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-xl text-white">Giriş Yap</CardTitle>
              <CardDescription className="text-slate-400">
                Hesabınıza giriş yaparak devam edin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {error && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-300">
                    E-posta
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
                  <Label htmlFor="password" className="text-slate-300">
                    Şifre
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="******"
                    className="border-slate-700 bg-slate-800/50 text-white placeholder:text-slate-500 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20"
                    {...register("password")}
                  />
                  {errors.password && (
                    <p className="text-xs text-red-400">{errors.password.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isLoading ? "Giriş yapılıyor..." : "Giriş Yap"}
                </Button>
              </form>

              <div className="mt-6 text-center text-sm text-slate-400">
                Hesabınız yok mu?{" "}
                <Link
                  href="/register"
                  className="font-medium text-emerald-500 hover:text-emerald-400 transition-colors"
                >
                  Kayıt Ol
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
