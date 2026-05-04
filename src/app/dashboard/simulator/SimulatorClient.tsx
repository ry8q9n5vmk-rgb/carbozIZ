"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calculator, TrendingDown } from "lucide-react";
import { DEFAULT_ETS_PRICE } from "@/lib/constants";
import { formatNumber } from "@/lib/format/number";
import { formatCurrency } from "@/lib/format/currency";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

const SCENARIOS = [
  { key: "current", label: "Mevcut Durum", reduction: 0, color: "#EF4444" },
  { key: "renewable", label: "Yenilenebilir Enerjiye Geçiş", reduction: 0.3, color: "#10B981" },
  { key: "efficiency", label: "Enerji Verimliliği", reduction: 0.15, color: "#3B82F6" },
  { key: "full", label: "Tam Dönüşüm", reduction: 0.5, color: "#8B5CF6" },
];

export default function SimulatorClient() {
  const [totalEmissions, setTotalEmissions] = useState(0);
  const [euEtsPrice, setEuEtsPrice] = useState(DEFAULT_ETS_PRICE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/simulator")
      .then(r => r.json())
      .then(data => {
        if (data.success) setTotalEmissions(data.data.totalEmissions);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const scenarios = SCENARIOS.map(s => {
    const emissions = totalEmissions * (1 - s.reduction);
    const cost = emissions * euEtsPrice;
    const savings = totalEmissions * euEtsPrice - cost;
    return { ...s, emissions, cost, savings };
  });

  const chartData = scenarios.map(s => ({
    name: s.label,
    maliyet: Math.round(s.cost),
    color: s.color,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Maliyet Simülatörü</h1>
        <p className="text-gray-400">Farklı senaryolarda CBAM maliyetlerinizi karşılaştırın</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Parameters */}
        <Card className="bg-[#1E293B] border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Calculator className="h-5 w-5 text-emerald-400" /> Parametreler
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-gray-400">Yıllık Toplam Emisyon (tonCO2e)</Label>
              <Input
                type="number"
                value={totalEmissions || ""}
                onChange={(e) => setTotalEmissions(parseFloat(e.target.value) || 0)}
                className="bg-[#0F172A] border-gray-600 text-white mt-1"
              />
              {loading && <p className="text-xs text-gray-500 mt-1">Veriler yükleniyor...</p>}
            </div>
            <div>
              <Label className="text-gray-400">AB ETS Fiyatı (EUR/ton): {euEtsPrice}</Label>
              <input
                type="range"
                min={50}
                max={150}
                value={euEtsPrice}
                onChange={(e) => setEuEtsPrice(parseInt(e.target.value))}
                className="w-full mt-2 accent-emerald-500"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>50 EUR</span>
                <span>150 EUR</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-gray-400">Senaryolar</Label>
              {SCENARIOS.map(s => (
                <div key={s.key} className="flex items-center gap-2 p-2 rounded bg-[#0F172A]">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-sm text-white flex-1">{s.label}</span>
                  <Badge variant="secondary" className="text-xs">
                    {s.reduction > 0 ? `-%${s.reduction * 100}` : "Baz"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scenarios.map(s => (
              <Card key={s.key} className="bg-[#1E293B] border-gray-700">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-sm font-medium text-white">{s.label}</span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-400">Emisyon</p>
                      <p className="text-lg font-bold text-white">{formatNumber(s.emissions)} <span className="text-xs text-gray-400">tonCO2e</span></p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Tahmini CBAM Maliyeti</p>
                      <p className="text-lg font-bold" style={{ color: s.color }}>{formatCurrency(s.cost)}</p>
                    </div>
                    {s.savings > 0 && (
                      <div className="flex items-center gap-1 text-emerald-400">
                        <TrendingDown className="h-3 w-3" />
                        <span className="text-sm">{formatCurrency(s.savings)} tasarruf</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-[#1E293B] border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Senaryo Karşılaştırması</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" tick={{ fill: "#9CA3AF", fontSize: 11 }} angle={-15} textAnchor="end" height={60} />
                  <YAxis tick={{ fill: "#9CA3AF", fontSize: 12 }} tickFormatter={(v) => `€${(v / 1000).toFixed(0)}K`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1E293B", border: "1px solid #374151", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff" }}
                    formatter={(value: any) => [formatCurrency(value as number), "Maliyet"]}
                  />
                  <Bar dataKey="maliyet" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
