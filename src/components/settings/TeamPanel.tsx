"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Eye, Loader2, Shield, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { ROLE_LABELS, type Role } from "@/lib/permissions";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

const roleBadgeClasses: Record<Role, string> = {
  ADMIN: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  USER: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  AUDITOR: "bg-sky-500/15 text-sky-300 border-sky-500/30",
};

export default function TeamPanel({ currentUserId }: { currentUserId?: string }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Create-form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("AUDITOR");
  const [creating, setCreating] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    const res = await fetch("/api/users");
    const data = await res.json();
    if (data.success) setUsers(data.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      toast.error("Tüm alanları doldurun");
      return;
    }
    if (password.length < 8) {
      toast.error("Parola en az 8 karakter olmalı");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Oluşturulamadı");
        return;
      }
      toast.success(
        role === "AUDITOR"
          ? "Denetçi hesabı oluşturuldu"
          : "Kullanıcı hesabı oluşturuldu"
      );
      setName("");
      setEmail("");
      setPassword("");
      setRole("AUDITOR");
      fetchUsers();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, userName: string) => {
    if (!confirm(`${userName} kullanıcısını silmek istediğinize emin misiniz?`)) return;
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      toast.success("Kullanıcı silindi");
      fetchUsers();
    } else {
      toast.error(data.error || "Silinemedi");
    }
  };

  return (
    <div className="space-y-6">
      {/* Yeni kullanıcı formu */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5">
        <div className="flex items-center gap-2 mb-4">
          <UserPlus className="h-5 w-5 text-emerald-400" />
          <h3 className="text-white font-semibold">Yeni Hesap Oluştur</h3>
        </div>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-gray-400">Ad Soyad</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ör. Ayşe Denetçi"
              className="bg-[#1E293B] border-gray-600 text-white"
            />
          </div>
          <div>
            <Label className="text-gray-400">E-posta</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="auditor@firma.com"
              className="bg-[#1E293B] border-gray-600 text-white"
            />
          </div>
          <div>
            <Label className="text-gray-400">Başlangıç Parolası</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 8 karakter"
              className="bg-[#1E293B] border-gray-600 text-white"
            />
          </div>
          <div>
            <Label className="text-gray-400">Rol</Label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full h-10 rounded-md border border-gray-600 bg-[#1E293B] text-white px-3"
            >
              <option value="AUDITOR">Denetçi (salt okunur)</option>
              <option value="USER">Kullanıcı (veri girişi)</option>
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              {role === "AUDITOR"
                ? "Denetçi tüm kayıtları görebilir; hiçbir değişiklik yapamaz."
                : "Kullanıcı kayıt girebilir ve onaya gönderebilir."}
            </p>
          </div>
          <div className="md:col-span-2">
            <Button
              type="submit"
              disabled={creating}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
            >
              {creating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Oluşturuluyor...
                </>
              ) : (
                <>
                  <UserPlus className="mr-2 h-4 w-4" /> Hesap Oluştur
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Mevcut kullanıcılar */}
      <div className="rounded-xl border border-white/10 bg-[#0F172A] overflow-hidden">
        <div className="flex items-center gap-2 p-4 border-b border-white/5">
          <Shield className="h-5 w-5 text-emerald-400" />
          <h3 className="text-white font-semibold">Mevcut Hesaplar</h3>
          <span className="ml-auto text-xs text-slate-500">
            {users.length} hesap
          </span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-gray-400">Yükleniyor...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            Henüz hesap yok
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-gray-400">Ad Soyad</TableHead>
                <TableHead className="text-gray-400">E-posta</TableHead>
                <TableHead className="text-gray-400">Rol</TableHead>
                <TableHead className="text-gray-400">Eklendi</TableHead>
                <TableHead className="text-gray-400 w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} className="border-white/5 hover:bg-white/[0.02]">
                  <TableCell className="text-white">
                    {u.name}
                    {u.id === currentUserId && (
                      <span className="ml-2 text-[10px] text-emerald-400">
                        (siz)
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-gray-300 text-sm">{u.email}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`gap-1 ${roleBadgeClasses[u.role]}`}
                    >
                      {u.role === "AUDITOR" && <Eye className="h-3 w-3" />}
                      {ROLE_LABELS[u.role]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-gray-400 text-xs">
                    {new Date(u.createdAt).toLocaleDateString("tr-TR")}
                  </TableCell>
                  <TableCell>
                    {u.role !== "ADMIN" && u.id !== currentUserId && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(u.id, u.name)}
                        className="h-8 w-8 text-gray-400 hover:text-red-400"
                        title="Kullanıcıyı sil"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Rol yetkileri açıklaması */}
      <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.04] p-4">
        <div className="flex items-center gap-2 mb-2">
          <Eye className="h-4 w-4 text-sky-400" />
          <span className="text-sm font-semibold text-sky-300">
            Denetçi Hesabı Nedir?
          </span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Denetçi hesabı; bağımsız muhasebeci, doğrulayıcı kuruluş veya iç
          denetim ekibi için tasarlanmıştır. Hesap sahibi emisyon kayıtlarını,
          CBAM raporlarını, tesisleri ve belgeleri eksiksiz görüntüleyebilir;
          ancak hiçbir veri ekleyemez, değiştiremez ya da silemez. Onay akışları
          yönetici tarafından yürütülür.
        </p>
      </div>
    </div>
  );
}
