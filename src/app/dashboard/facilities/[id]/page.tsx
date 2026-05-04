// Her mutation revalidatePath("/dashboard", "layout") tetikler; force-dynamic
// ile birlikte tesis detayı her açılışta en son emisyon kayıtlarını yansıtır.
export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin } from "lucide-react";
import Link from "next/link";
import { formatNumber } from "@/lib/format/number";
import { computeFootprintTotals } from "@/lib/emission-totals";
import { type EmissionStatus } from "@/lib/permissions";
import { MONTH_LABELS } from "@/lib/labels/months";
import { STATUS_LABELS, STATUS_BADGE_CLASSES } from "@/lib/labels/status";

export default async function FacilityDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.companyId) redirect("/login");

  const facility = await prisma.facility.findUnique({
    where: { id: params.id },
    include: {
      emissionRecords: {
        orderBy: [{ year: "desc" }, { month: "desc" }],
        include: { entries: true },
      },
    },
  });

  // Kayıt yok veya başka firmaya ait → 404
  if (!facility || facility.companyId !== session.user.companyId) return notFound();

  // Tek gerçek kaynak — dashboard, tesis listesi, PDF, XML ve CBAM raporuyla
  // birebir aynı: Kapsam 1 + Kapsam 2 + Kapsam 3 (gömülü).
  const fp = computeFootprintTotals(facility.emissionRecords);
  const totalScope1 = fp.scope1;
  const totalScope2 = fp.scope2;
  const totalEmbedded = fp.scope3;
  const totalAll = fp.total;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/facilities">
          <Button
            variant="ghost"
            className="text-gray-400 hover:text-white gap-2 px-3"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm font-medium">Tesis Listesine Dön</span>
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">{facility.name}</h1>
          <p className="text-gray-400 flex items-center gap-1">
            <MapPin className="h-3 w-3" /> {facility.city}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-[#1E293B] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400">Toplam Emisyon</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">
              {formatNumber(totalAll)} <span className="text-sm text-gray-400">tonCO2e</span>
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#1E293B] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400">Kapsam 1</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-400">
              {formatNumber(totalScope1)} <span className="text-sm text-gray-400">tonCO2e</span>
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#1E293B] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400">Kapsam 2</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-400">
              {formatNumber(totalScope2)} <span className="text-sm text-gray-400">tonCO2e</span>
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#1E293B] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400">Kapsam 3 Gömülü</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-400">
              {formatNumber(totalEmbedded)} <span className="text-sm text-gray-400">tonCO2e</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-[#1E293B] border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Emisyon Kayıtları</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {facility.emissionRecords.length === 0 ? (
            <div className="p-10 text-center text-gray-400">
              <p className="text-sm">
                Bu tesis için henüz onaylanmış bir emisyon kaydı bulunmamaktadır.
              </p>
              <Link
                href="/dashboard/emissions"
                className="mt-3 inline-block text-xs text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
              >
                Emisyon kaydı ekle →
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700 hover:bg-transparent">
                  <TableHead className="text-gray-400">Dönem</TableHead>
                  <TableHead className="text-gray-400 text-right">Kapsam 1 (tonCO2e)</TableHead>
                  <TableHead className="text-gray-400 text-right">Kapsam 2 (tonCO2e)</TableHead>
                  <TableHead className="text-gray-400 text-right">Kapsam 3 (tonCO2e)</TableHead>
                  <TableHead className="text-gray-400 text-right">Toplam (tonCO2e)</TableHead>
                  <TableHead className="text-gray-400">Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {facility.emissionRecords.map((r) => {
                  const rowTotal = r.scope1Total + r.scope2Total + (r.embeddedTotal ?? 0);
                  const status = (r.status as EmissionStatus) ?? "DRAFT";
                  return (
                    <TableRow key={r.id} className="border-gray-700 hover:bg-[#0F172A]">
                      <TableCell className="text-white">
                        {MONTH_LABELS[r.month - 1]} {r.year}
                      </TableCell>
                      <TableCell className="text-emerald-400 text-right tabular-nums">{formatNumber(r.scope1Total)}</TableCell>
                      <TableCell className="text-blue-400 text-right tabular-nums">{formatNumber(r.scope2Total)}</TableCell>
                      <TableCell className="text-amber-400 text-right tabular-nums">{formatNumber(r.embeddedTotal ?? 0)}</TableCell>
                      <TableCell className="text-white font-medium text-right tabular-nums">{formatNumber(rowTotal)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={STATUS_BADGE_CLASSES[status]}
                        >
                          {STATUS_LABELS[status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
