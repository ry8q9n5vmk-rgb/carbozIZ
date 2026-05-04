"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Building2,
  Crown,
  Plug,
  Shield,
  User,
  Users,
  Zap,
} from "lucide-react";
import { isAdmin } from "@/lib/permissions";
import TeamPanel from "@/components/settings/TeamPanel";
import ApiKeyPanel from "@/components/settings/ApiKeyPanel";
import SecurityInfo from "@/components/security/SecurityInfo";
import { CompanyInfoSection } from "./CompanyInfoSection";
import { PlanSection } from "./PlanSection";
import { ProfileSection } from "./ProfileSection";
import { EmissionFactorsSection } from "./EmissionFactorsSection";
import type { SettingsResponse } from "./types";

/**
 * Settings sayfasının tab orchestrator'ı.
 *
 * Her tab kendi card'ını + form'unu içerir; bu component sadece tab listesi
 * + admin-gated tab'ları (Ekip, Entegrasyonlar) kontrol eder.
 *
 * Veri prop ile geliyor (page-level useApi); böylece her tab açıldığında
 * ayrı fetch tetiklenmiyor.
 */
export function SettingsTabs({ data }: { data: SettingsResponse }) {
  const { user, company, factors } = data;
  const admin = isAdmin(user?.role);

  return (
    <Tabs defaultValue="company" className="space-y-4">
      <TabsList className="bg-[#1E293B] border border-gray-700">
        <TabsTrigger
          value="company"
          className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
        >
          <Building2 className="mr-2 h-4 w-4" /> Şirket Bilgileri
        </TabsTrigger>
        <TabsTrigger
          value="plan"
          className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
        >
          <Crown className="mr-2 h-4 w-4" /> Plan & Abonelik
        </TabsTrigger>
        <TabsTrigger
          value="profile"
          className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
        >
          <User className="mr-2 h-4 w-4" /> Profil
        </TabsTrigger>
        <TabsTrigger
          value="factors"
          className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
        >
          <Zap className="mr-2 h-4 w-4" /> Emisyon Faktörleri
        </TabsTrigger>
        {admin && (
          <TabsTrigger
            value="team"
            className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
          >
            <Users className="mr-2 h-4 w-4" /> Ekip & Denetçi
          </TabsTrigger>
        )}
        {admin && (
          <TabsTrigger
            value="integrations"
            className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
          >
            <Plug className="mr-2 h-4 w-4" /> Entegrasyonlar
          </TabsTrigger>
        )}
        <TabsTrigger
          value="security"
          className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white"
        >
          <Shield className="mr-2 h-4 w-4" /> Güvenlik & Gizlilik
        </TabsTrigger>
      </TabsList>

      <TabsContent value="company">
        <CompanyInfoSection user={user} company={company} />
      </TabsContent>

      <TabsContent value="plan">
        <PlanSection company={company} />
      </TabsContent>

      <TabsContent value="profile">
        <ProfileSection user={user} />
      </TabsContent>

      <TabsContent value="factors">
        <EmissionFactorsSection factors={factors} />
      </TabsContent>

      {admin && (
        <TabsContent value="team">
          <Card className="bg-[#1E293B] border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-400" />
                Ekip & Denetçi Yönetimi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TeamPanel currentUserId={user?.id} />
            </CardContent>
          </Card>
        </TabsContent>
      )}

      {admin && (
        <TabsContent value="integrations">
          <Card className="bg-[#1E293B] border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Plug className="h-5 w-5 text-emerald-400" />
                Entegrasyonlar & ERP Anahtarları
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ApiKeyPanel />
            </CardContent>
          </Card>
        </TabsContent>
      )}

      <TabsContent value="security">
        <Card className="bg-[#1E293B] border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Shield className="h-5 w-5 text-emerald-400" />
              Güvenlik & Gizlilik
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SecurityInfo variant="settings" />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
