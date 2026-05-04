"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PieChart as PieIcon } from "lucide-react";
import { formatNumber } from "@/lib/format/number";

interface ScopeDistributionProps {
  scope1Total: number;
  scope2Total: number;
  scope3Total: number; // Gömülü (embedded) emisyon — Kapsam 3
}

const COLORS = ["#10B981", "#3B82F6", "#F59E0B"];

export default function ScopeDistribution({
  scope1Total,
  scope2Total,
  scope3Total,
}: ScopeDistributionProps) {
  const total =
    (scope1Total ?? 0) + (scope2Total ?? 0) + (scope3Total ?? 0);

  const pct = (v: number) =>
    total > 0 ? ((v / total) * 100).toFixed(1) : "0.0";

  const data = [
    {
      name: "Kapsam 1",
      value: scope1Total ?? 0,
      percentage: pct(scope1Total ?? 0),
      hint: "Doğrudan emisyon",
    },
    {
      name: "Kapsam 2",
      value: scope2Total ?? 0,
      percentage: pct(scope2Total ?? 0),
      hint: "Dolaylı enerji",
    },
    {
      name: "Kapsam 3",
      value: scope3Total ?? 0,
      percentage: pct(scope3Total ?? 0),
      hint: "Gömülü / Hammadde",
    },
  ];

  const renderCustomLabel = (props: any) => {
    const { cx, cy, midAngle, innerRadius, outerRadius, index } = props;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (total === 0) return null;
    const value = Number(data[index].percentage);
    if (!isFinite(value) || value < 4) return null;

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={13}
        fontWeight={600}
      >
        {`%${data[index].percentage}`}
      </text>
    );
  };

  const isEmpty = total <= 0;

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Kapsam Dağılımı</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[350px] w-full">
          {isEmpty ? (
            <EmptyChartState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={110}
                  paddingAngle={3}
                  dataKey="value"
                  labelLine={false}
                  label={renderCustomLabel}
                >
                  {data.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index]}
                      stroke="transparent"
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--foreground))",
                  }}
                  formatter={(value: any, _name: any, entry: any) => [
                    `${formatNumber(value as number)} tonCO2e (%${
                      entry?.payload?.percentage ?? "0.0"
                    })`,
                    entry?.payload?.name ?? "",
                  ]}
                />
                <Legend
                  wrapperStyle={{
                    color: "hsl(var(--muted-foreground))",
                    fontSize: 13,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        {!isEmpty && (
          <div className="mt-2 space-y-2">
            {data.map((item, index) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: COLORS[index] }}
                  />
                  <span className="text-muted-foreground">
                    {item.name}
                    <span className="ml-1.5 text-xs text-muted-foreground/70">
                      · {item.hint}
                    </span>
                  </span>
                </div>
                <span className="font-medium tabular-nums">
                  {formatNumber(item.value)} tonCO2e
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyChartState() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.06]">
        <PieIcon className="h-6 w-6 text-slate-400 opacity-60" />
      </div>
      <p className="mt-3 text-sm font-medium text-slate-200">
        Henüz kapsam verisi yok
      </p>
      <p className="mt-1 text-xs text-muted-foreground max-w-[240px]">
        Bu dönem için emisyon verisi bulunmuyor. Yeni kayıt ekleyerek başlayın.
      </p>
    </div>
  );
}
