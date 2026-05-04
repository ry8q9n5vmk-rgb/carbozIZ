"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Factory, MapPin, AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatNumber } from "@/lib/format/number";

interface Facility {
  id: string;
  name: string;
  city: string;
  description: string | null;
  createdAt: string;
  _count?: { emissionRecords: number };
  emissionCount?: number;
  totalScope1?: number;
  totalScope2?: number;
  totalScope3?: number;
  totalEmission?: number;
  incompleteRecords?: number;
}

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const router = useRouter();

  const fetchFacilities = async () => {
    const res = await fetch("/api/facilities");
    const data = await res.json();
    if (data.success) setFacilities(data.data);
    setLoading(false);
  };

  useEffect(() => { fetchFacilities(); }, []);

  const handleCreate = async () => {
    if (!name || !city) { toast.error("Tesis adı ve şehir gereklidir"); return; }
    const res = await fetch("/api/facilities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, city, description }),
    });
    const data = await res.json();
    if (data.success) {
      toast.success("Tesis başarıyla oluşturuldu");
      setOpen(false);
      setName(""); setCity(""); setDescription("");
      fetchFacilities();
      // RSC ağacındaki diğer sayfaların (dashboard KPI'ları, detay sayfaları)
      // ani olarak tazelenmesi için server komponentleri yeniden render et.
      router.refresh();
    } else {
      toast.error(data.error || "Hata oluştu");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tesisler</h1>
          <p className="text-sm text-gray-400 sm:text-base">Şirketinize ait üretim tesislerini yönetin</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700">
              <Plus className="mr-2 h-4 w-4" /> Yeni Tesis Ekle
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#1E293B] border-gray-700 text-white">
            <DialogHeader>
              <DialogTitle>Yeni Tesis Ekle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Tesis Adı</Label>
                <Input placeholder="örn. İskenderun Fabrikası" value={name} onChange={(e) => setName(e.target.value)} className="bg-[#0F172A] border-gray-600 text-white" />
              </div>
              <div>
                <Label>Şehir</Label>
                <Input placeholder="örn. İskenderun" value={city} onChange={(e) => setCity(e.target.value)} className="bg-[#0F172A] border-gray-600 text-white" />
              </div>
              <div>
                <Label>Açıklama</Label>
                <Textarea placeholder="Tesis hakkında kısa açıklama..." value={description} onChange={(e) => setDescription(e.target.value)} className="bg-[#0F172A] border-gray-600 text-white" />
              </div>
              <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-700">Kaydet</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-[#1E293B] border-gray-700">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-gray-400">Yükleniyor...</div>
          ) : facilities.length === 0 ? (
            <div className="p-8 text-center text-gray-400">Henüz tesis eklenmemiş</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700 hover:bg-transparent">
                  <TableHead className="text-gray-400">Tesis Adı</TableHead>
                  <TableHead className="text-gray-400">Şehir</TableHead>
                  <TableHead className="text-gray-400">Kayıt Sayısı</TableHead>
                  <TableHead className="text-gray-400 text-right tabular-nums">Kapsam 1</TableHead>
                  <TableHead className="text-gray-400 text-right tabular-nums">Kapsam 2</TableHead>
                  <TableHead className="text-gray-400 text-right tabular-nums">Kapsam 3</TableHead>
                  <TableHead className="text-gray-400 text-right tabular-nums">Toplam Emisyon</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {facilities.map((f) => {
                  const s1 = f.totalScope1 ?? 0;
                  const s2 = f.totalScope2 ?? 0;
                  const s3 = f.totalScope3 ?? 0;
                  const total = f.totalEmission ?? 0;
                  const count = f.emissionCount ?? f._count?.emissionRecords ?? 0;
                  const incomplete = f.incompleteRecords ?? 0;
                  return (
                  <TableRow
                    key={f.id}
                    className="border-gray-700 cursor-pointer hover:bg-[#0F172A]"
                    onClick={() => router.push(`/dashboard/facilities/${f.id}`)}
                  >
                    <TableCell className="text-white font-medium">
                      <div className="flex items-center gap-2">
                        <Factory className="h-4 w-4 text-emerald-500" />
                        <span>{f.name}</span>
                        {incomplete > 0 && (
                          <span
                            title={`${incomplete} kayıtta CN kodu veya üretim miktarı eksik — AB portalı için zorunludur`}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {incomplete} eksik
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-300">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-gray-500" />
                        {f.city}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-blue-500/20 text-blue-400">
                        {count} kayıt
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-gray-300 tabular-nums">
                      {s1 > 0 ? formatNumber(s1) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-gray-300 tabular-nums">
                      {s2 > 0 ? formatNumber(s2) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-gray-300 tabular-nums">
                      {s3 > 0 ? formatNumber(s3) : "—"}
                    </TableCell>
                    <TableCell className="text-right text-white font-semibold tabular-nums">
                      {total > 0 ? `${formatNumber(total)} tCO₂e` : "—"}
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
