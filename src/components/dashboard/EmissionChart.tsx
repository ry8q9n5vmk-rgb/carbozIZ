"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BarChart3 } from "lucide-react";
import { formatNumber } from "@/lib/format/number";
import { MONTH_LABELS } from "@/lib/labels/months";

interface MonthlyData {
  month: number;
  scope1: number;
  scope2: number;
  scope3: number; // Embedded (hammadde / gömülü)
}

interface EmissionChartProps {
  data: MonthlyData[];
}

export default function EmissionChart({ data }: EmissionChartProps) {
  const safeData = Array.isArray(data) ? data : [];
  const chartData = safeData.map((d) => ({
    name: MONTH_LABELS[d.month - 1],
    "Kapsam 1": d.scope1 ?? 0,
    "Kapsam 2": d.scope2 ?? 0,
    "Kapsam 3": d.scope3 ?? 0,
  }));

  // Dinamik Y ekseni: maksimum aylık toplam + %15 başlık boşluğu, en alt limit 10.
  // "60 civarı kilitli" davranışını ortadan kaldırır — gerçek veri 900+ olsa bile
  // eksen veriye göre otomatik ölçeklenir.
  const maxMonthly = chartData.reduce(
    (m, row) =>
      Math.max(m, row["Kapsam 1"] + row["Kapsam 2"] + row["Kapsam 3"]),
    0
  );
  const yMax = maxMonthly > 0 ? Math.ceil(maxMonthly * 1.15) : 10;
  const isEmpty = chartData.length === 0 || maxMonthly <= 0;

  return (
    <Card className="group relative overflow-hidden border-white/[0.06] bg-gradient-to-br from-slate-900/80 to-slate-900/40 backdrop-blur-sm transition-all duration-300 hover:border-white/[0.12]">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">
            Aylık Emisyon Dağılımı
          </CardTitle>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Kapsam 1
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
              Kapsam 2
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Kapsam 3
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full">
          {isEmpty ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.06]">
                <BarChart3 className="h-6 w-6 text-slate-400 opacity-60" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-200">
                Bu dönem için aylık veri yok
              </p>
              <p className="mt-1 text-xs text-muted-foreground max-w-[300px]">
                Bu dönem için emisyon verisi bulunmuyor. Yeni kayıt ekleyerek başlayın.
              </p>
            </div>
          ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="scope1Gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0.6} />
                </linearGradient>
                <linearGradient id="scope2Gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.6} />
                </linearGradient>
                <linearGradient id="scope3Gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.6} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.04)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "rgba(148,163,184,0.7)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: "rgba(148,163,184,0.7)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                domain={[0, yMax]}
                allowDataOverflow={false}
                tickFormatter={(value) => formatNumber(value, 0)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(15,23,42,0.95)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  color: "#f8fafc",
                  backdropFilter: "blur(10px)",
                  boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
                }}
                labelStyle={{ color: "#f8fafc", fontWeight: 600, marginBottom: 4 }}
                formatter={(value: any) => [
                  `${formatNumber(value as number)} tonCO2e`,
                ]}
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
              />
              <Legend content={() => null} />
              <Bar
                dataKey="Kapsam 1"
                stackId="emissions"
                fill="url(#scope1Gradient)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="Kapsam 2"
                stackId="emissions"
                fill="url(#scope2Gradient)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="Kapsam 3"
                stackId="emissions"
                fill="url(#scope3Gradient)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
