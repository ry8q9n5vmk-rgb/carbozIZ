"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import {
  Mail,
  Phone,
  Send,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Loader2,
  ArrowLeft,
  LayoutDashboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SUPPORT_EMAIL = "destek@carboniz.com";
const SUPPORT_PHONE = "+90 212 000 00 00";

const categories = [
  { value: "GENERAL", label: "Genel Soru" },
  { value: "BUG", label: "Hata Bildirimi" },
  { value: "FEATURE", label: "Özellik Talebi" },
  { value: "BILLING", label: "Faturalama" },
  { value: "OTHER", label: "Diğer" },
];

interface FormState {
  name: string;
  email: string;
  company: string;
  category: string;
  subject: string;
  message: string;
}

const initialForm: FormState = {
  name: "",
  email: "",
  company: "",
  category: "GENERAL",
  subject: "",
  message: "",
};

export default function ContactPage() {
  // Kullanıcı giriş yapmışsa "Kontrol Paneli", yapmamışsa "Ana Sayfa" linki
  // göster — iletişim sayfası hem marketing hem dashboard akışında açılıyor
  // ve her iki durumda da geri dönüş yolu belli olmalı.
  const { data: session } = useSession();
  const isAuthed = !!session?.user;
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
    ticketId?: string;
  } | null>(null);

  const updateField = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setResult({
          type: "error",
          message: data.error ?? "Talebiniz gönderilemedi. Lütfen tekrar deneyin.",
        });
      } else {
        setResult({
          type: "success",
          message: data.mailSent
            ? "Talebiniz başarıyla iletildi. En kısa sürede size geri dönüş yapacağız."
            : "Talebiniz kaydedildi. Ekibimiz inceledikten sonra size geri dönüş yapacaktır.",
          ticketId: data.ticketId,
        });
        setForm(initialForm);
      }
    } catch {
      setResult({
        type: "error",
        message: "Bağlantı hatası. Lütfen internet bağlantınızı kontrol edin.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A1628] text-white noise-bg">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0A1628]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="CarbonIZ" width={44} height={44} />
            <span className="font-[var(--font-brand)] text-xl font-extrabold tracking-tight uppercase">
              Carbon<span className="text-emerald-400">IZ</span>
            </span>
          </Link>
          {isAuthed ? (
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors duration-200"
            >
              <LayoutDashboard className="h-4 w-4" />
              Kontrol Paneli
            </Link>
          ) : (
            <Link
              href="/"
              className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors duration-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Ana Sayfa
            </Link>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[400px] w-[600px] rounded-full bg-emerald-500/[0.06] blur-[120px]" />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 pt-16 pb-8 text-center sm:px-6">
          <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.08] px-4 py-2 text-sm text-emerald-400 backdrop-blur-sm mb-6">
            <MessageSquare className="h-3.5 w-3.5" />
            Size yardımcı olmak için buradayız
          </div>
          <h1 className="animate-fade-in-up text-4xl font-bold tracking-tight sm:text-5xl">
            Bize Ulaşın
          </h1>
          <p className="animate-fade-in-up mt-4 text-lg text-slate-400 max-w-2xl mx-auto" style={{ animationDelay: "0.1s" }}>
            Sorularınız, geri bildirimleriniz veya teknik destek talepleriniz için
            ekibimiz ile iletişime geçin. En kısa sürede size geri dönüş yapacağız.
          </p>
        </div>
      </section>

      {/* Contact options */}
      <section className="relative">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="group premium-card p-6 transition-all duration-300 hover:translate-y-[-2px]">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/20">
                  <Phone className="h-5 w-5 text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-emerald-400 uppercase tracking-wider">
                    Telefon
                  </p>
                  <p className="mt-1 text-base font-semibold text-white">
                    Doğrudan konuşmak isterseniz
                  </p>
                  <a
                    href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}
                    className="mt-2 block text-lg font-bold text-white hover:text-emerald-400 transition-colors tabular-nums"
                  >
                    {SUPPORT_PHONE}
                  </a>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Hafta içi 09:00 - 18:00
                  </p>
                </div>
              </div>
            </div>

            <div className="group premium-card p-6 transition-all duration-300 hover:translate-y-[-2px]">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 ring-1 ring-blue-500/20">
                  <Mail className="h-5 w-5 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-blue-400 uppercase tracking-wider">
                    E-posta
                  </p>
                  <p className="mt-1 text-base font-semibold text-white">
                    Yazılı iletişim için
                  </p>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="mt-2 block text-base font-semibold text-white hover:text-blue-400 transition-colors break-all"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  <p className="mt-1.5 text-xs text-slate-500">
                    24 saat içinde yanıt
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Form */}
      <section className="relative">
        <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
          <div className="premium-card p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white">Destek Talebi Oluştur</h2>
              <p className="mt-1.5 text-sm text-slate-400">
                Formu doldurun, ekibimiz size en kısa sürede ulaşsın.
              </p>
            </div>

            {result && (
              <div
                className={`mb-6 flex items-start gap-3 rounded-xl p-4 ${
                  result.type === "success"
                    ? "bg-emerald-500/10 border border-emerald-500/20"
                    : "bg-red-500/10 border border-red-500/20"
                }`}
              >
                {result.type === "success" ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
                ) : (
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-400 mt-0.5" />
                )}
                <div className="flex-1">
                  <p
                    className={`text-sm font-medium ${
                      result.type === "success" ? "text-emerald-300" : "text-red-300"
                    }`}
                  >
                    {result.type === "success" ? "Talebiniz alındı!" : "Bir sorun oluştu"}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">{result.message}</p>
                  {result.ticketId && (
                    <p className="mt-2 text-xs text-slate-500">
                      Talep numaranız: <span className="font-mono text-emerald-400">#{result.ticketId}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-slate-300">
                    Ad Soyad <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="name"
                    required
                    placeholder="Adınız Soyadınız"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    className="bg-white/[0.02] border-white/10 focus:border-emerald-500/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-300">
                    E-posta <span className="text-red-400">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    placeholder="ornek@firma.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="bg-white/[0.02] border-white/10 focus:border-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="company" className="text-slate-300">
                    Firma
                  </Label>
                  <Input
                    id="company"
                    placeholder="Firma adınız (opsiyonel)"
                    value={form.company}
                    onChange={(e) => updateField("company", e.target.value)}
                    className="bg-white/[0.02] border-white/10 focus:border-emerald-500/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-slate-300">
                    Kategori
                  </Label>
                  <Select
                    value={form.category}
                    onValueChange={(v) => updateField("category", v)}
                  >
                    <SelectTrigger className="bg-white/[0.02] border-white/10 focus:border-emerald-500/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject" className="text-slate-300">
                  Konu <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="subject"
                  required
                  placeholder="Talebinizi kısaca özetleyin"
                  value={form.subject}
                  onChange={(e) => updateField("subject", e.target.value)}
                  className="bg-white/[0.02] border-white/10 focus:border-emerald-500/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message" className="text-slate-300">
                  Mesajınız <span className="text-red-400">*</span>
                </Label>
                <Textarea
                  id="message"
                  required
                  rows={6}
                  placeholder="Lütfen sorununuzu veya talebinizi detaylı şekilde açıklayın..."
                  value={form.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  className="bg-white/[0.02] border-white/10 focus:border-emerald-500/50 resize-none"
                />
                <p className="text-xs text-slate-500">
                  {form.message.length} / 5000 karakter
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-500">
                  <span className="text-red-400">*</span> Zorunlu alanlar
                </p>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="glow-button bg-emerald-600 hover:bg-emerald-500 text-white px-6"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Gönderiliyor...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Talebi Gönder
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#060E1A]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <Image src="/logo.png" alt="CarbonIZ" width={36} height={36} />
              <span className="font-[var(--font-brand)] text-base font-extrabold tracking-tight uppercase">
                Carbon<span className="text-emerald-400">IZ</span>
              </span>
            </div>
            <p className="text-sm text-slate-600">
              &copy; 2025 CarbonIZ. Tüm hakları saklıdır.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
