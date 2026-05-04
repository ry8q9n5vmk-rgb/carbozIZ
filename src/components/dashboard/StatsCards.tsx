"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/format/number";
import { formatCurrency } from "@/lib/format/currency";
import {
  Activity,
  Flame,
  Zap,
  Gauge,
  Package,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

interface StatsCardsProps {
  totalEmissions: number;
  previousYearChange: number;
  cbamCost: number;
  scope1Total: number;
  scope2Total: number;
  embeddedTotal?: number;
  emissionIntensity?: number;
  intensityChange?: number;
  totalProduction?: number;
}

export default function StatsCards({
  totalEmissions,
  previousYearChange,
  cbamCost,
  scope1Total,
  scope2Total,
  embeddedTotal = 0,
  emissionIntensity = 0,
  intensityChange = 0,
  totalProduction = 0,
}: StatsCardsProps) {
  const isIncrease = previousYearChange > 0;
  const changeText = `${isIncrease ? "+" : ""}${formatNumber(previousYearChange, 1)}%`;
  const intensityIncrease = intensityChange > 0;
  const intensityText = `${intensityIncrease ? "+" : ""}${formatNumber(intensityChange, 1)}%`;
  const hasIntensity = emissionIntensity > 0;

  const cards = [
    {
      title: "Ürün Başına Emisyon",
      value: hasIntensity
        ? `${formatNumber(emissionIntensity, 4)} tCO2e/ton`
        : "— veri yok",
      subtitle: hasIntensity
        ? `${formatNumber(totalProduction, 0)} ton üretim üzerinden`
        : "Üretim miktarı girilmemiş",
      icon: Gauge,
      gradient: "from-emerald-400/25 via-emerald-500/10 to-transparent",
      iconBg: "bg-emerald-400/15 ring-emerald-400/30",
      iconColor: "text-emerald-300",
      barColor: "from-emerald-400 to-emerald-400/0",
      trend:
        hasIntensity && intensityChange !== 0 ? (
          <Badge
            variant="outline"
            className={`ml-2 gap-1 text-xs ${
              intensityIncrease
                ? "border-red-500/30 bg-red-500/10 text-red-400"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {intensityIncrease ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {intensityText}
          </Badge>
        ) : null,
    },
    {
      title: "Toplam Emisyon",
      value: `${formatNumber(totalEmissions)} tonCO2e`,
      subtitle: "Yıllık toplam karbon emisyonu",
      icon: Activity,
      gradient: "from-emerald-500/20 via-emerald-500/5 to-transparent",
      iconBg: "bg-emerald-500/10 ring-emerald-500/20",
      iconColor: "text-emerald-400",
      barColor: "from-emerald-500 to-emerald-500/0",
      trend: (
        <Badge
          variant="outline"
          className={`ml-2 gap-1 text-xs ${
            isIncrease
              ? "border-red-500/30 bg-red-500/10 text-red-400"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
          }`}
        >
          {isIncrease ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {changeText}
        </Badge>
      ),
    },
    {
      title: "Kapsam 1 Emisyonları",
      value: `${formatNumber(scope1Total)} tonCO2e`,
      subtitle: "Doğrudan emisyonlar",
      icon: Flame,
      gradient: "from-orange-500/20 via-orange-500/5 to-transparent",
      iconBg: "bg-orange-500/10 ring-orange-500/20",
      iconColor: "text-orange-400",
      barColor: "from-orange-500 to-orange-500/0",
      trend: null,
    },
    {
      title: "Kapsam 2 Emisyonları",
      value: `${formatNumber(scope2Total)} tonCO2e`,
      subtitle: "Dolaylı enerji emisyonları",
      icon: Zap,
      gradient: "from-purple-500/20 via-purple-500/5 to-transparent",
      iconBg: "bg-purple-500/10 ring-purple-500/20",
      iconColor: "text-purple-400",
      barColor: "from-purple-500 to-purple-500/0",
      trend: null,
    },
    {
      title: "Kapsam 3 (Gömülü)",
      value: `${formatNumber(embeddedTotal)} tonCO2e`,
      subtitle: "Satın alınan hammaddelerin gömülü emisyonu",
      icon: Package,
      gradient: "from-amber-500/20 via-amber-500/5 to-transparent",
      iconBg: "bg-amber-500/10 ring-amber-500/20",
      iconColor: "text-amber-400",
      barColor: "from-amber-500 to-amber-500/0",
      trend: null,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 stagger-children">
      {cards.map((card, idx) => (
        <Card
          key={card.title}
          className={`group relative overflow-hidden border-white/[0.06] bg-gradient-to-br from-slate-900/80 to-slate-900/40 backdrop-blur-sm transition-all duration-300 hover:border-white/[0.12] hover:translate-y-[-2px] hover:shadow-xl ${
            idx === 0 ? "ring-1 ring-emerald-400/20" : ""
          }`}
        >
          {/* Subtle gradient overlay on hover */}
          <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />

          <CardHeader className="relative flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.iconBg} ring-1 transition-transform duration-300 group-hover:scale-110`}>
              <card.icon className={`h-4 w-4 ${card.iconColor}`} />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="flex items-center">
              <span className={`${idx === 0 ? "text-2xl lg:text-[1.7rem]" : "text-2xl"} font-bold tracking-tight`}>{card.value}</span>
              {card.trend}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {card.subtitle}
            </p>
          </CardContent>

          {/* Bottom accent bar */}
          <div className={`absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${card.barColor} opacity-50 transition-opacity duration-300 group-hover:opacity-100`} />
        </Card>
      ))}
    </div>
  );
}
