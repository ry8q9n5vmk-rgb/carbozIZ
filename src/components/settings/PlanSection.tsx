"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowUpRight, Check, Crown, X } from "lucide-react";
import { PLANS, getPlan, formatFacilityLimit } from "@/lib/plan";
import type { SettingsCompany } from "./types";

/**
 * Plan & Abonelik tab'ı — sadece görüntüleme. Plan değişikliği satış ekibi
 * tarafından (manuel) yapıldığı için form yok; CTA `/contact` sayfasına yönlendirir.
 */
export function PlanSection({ company }: { company: SettingsCompany | null }) {
  const currentPlan = getPlan(company?.plan);

  return (
    <Card className="bg-[#1E293B] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Crown className="h-5 w-5 text-amber-400" />
          Plan & Abonelik
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">
                Mevcut Plan
              </p>
              <div className="mt-1 flex items-center gap-3">
                <span className="text-2xl font-bold text-white">
                  {currentPlan.label}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-medium ${currentPlan.badgeColor}`}
                >
                  {currentPlan.price}
                </span>
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Tesis limiti:{" "}
                <span className="text-white">
                  {formatFacilityLimit(currentPlan.facilityLimit)}
                </span>
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2.5 transition-colors"
            >
              Plan Değiştir
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {Object.values(PLANS).map((p) => {
            const isCurrent = p.key === currentPlan.key;
            return (
              <div
                key={p.key}
                className={`rounded-xl border p-5 transition-colors ${
                  isCurrent
                    ? "border-emerald-500/40 bg-emerald-500/[0.04]"
                    : "border-white/10 bg-[#0F172A]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">{p.label}</h3>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                      AKTİF
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-400">{p.price}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  <FeatureRow on label={formatFacilityLimit(p.facilityLimit)} />
                  <FeatureRow on={p.features.simulator} label="Maliyet Simülatörü" />
                  <FeatureRow on={p.features.aiAnalysis} label="AI Analiz" />
                  <FeatureRow on={p.features.apiAccess} label="API Erişimi" />
                  <FeatureRow on={p.features.dedicatedSupport} label="Özel Destek" />
                </ul>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-gray-500">
          Plan değişikliği talepleriniz için satış ekibimizle iletişime geçin.
          Yükseltme/düşürme manuel olarak yapılır.
        </p>
      </CardContent>
    </Card>
  );
}

function FeatureRow({ on, label }: { on: boolean; label: string }) {
  return (
    <li
      className={`flex items-center gap-2 ${on ? "text-gray-300" : "text-gray-600"}`}
    >
      {on ? (
        <Check className="h-4 w-4 text-emerald-400 shrink-0" />
      ) : (
        <X className="h-4 w-4 shrink-0" />
      )}
      {label}
    </li>
  );
}
