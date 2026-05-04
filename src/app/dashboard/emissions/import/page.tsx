"use client";

import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, UploadCloud } from "lucide-react";
import Link from "next/link";
import ImportWizard from "@/components/import/ImportWizard";
import { canWrite } from "@/lib/permissions";

export default function EmissionImportPage() {
  const { data: session } = useSession();
  const role = session?.user?.role;
  const writable = canWrite(role);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-slate-400 hover:text-white"
        >
          <Link href="/dashboard/emissions">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Emisyonlar
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <UploadCloud className="h-6 w-6 text-emerald-400" />
            Toplu İçe Aktarma
          </h1>
          <p className="text-gray-400 text-sm">
            Excel veya CSV dosyasından tek seferde birden fazla emisyon kaydı oluşturun.
          </p>
        </div>
      </div>

      <Card className="bg-[#1E293B] border-gray-700">
        <CardHeader>
          <CardTitle className="text-white text-lg">Dosya → Eşleştir → Aktar</CardTitle>
        </CardHeader>
        <CardContent>
          {writable ? (
            <ImportWizard />
          ) : (
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-200">
              Denetçi rolü içe aktarma yapamaz. Bu sayfaya yazma yetkisine sahip bir
              hesapla giriş yapmalısınız.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
