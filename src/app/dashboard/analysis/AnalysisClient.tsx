"use client";

import { useState } from "react";
import {
  Brain,
  TrendingDown,
  AlertTriangle,
  Lightbulb,
  Target,
  BarChart3,
  Loader2,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatNumber } from "@/lib/format/number";
import { formatCurrency } from "@/lib/format/currency";

interface AnalysisSummary {
  totalEmissions: string;
  scope1Total: string;
  scope2Total: string;
  scope3Total: string;
  yoyChange: string;
  facilityCount: number;
  estimatedCbamCost: string;
  peakMonth: string;
  year: number;
}

interface AnalysisResponse {
  success: boolean;
  analysis: string;
  summary: AnalysisSummary;
  error?: string;
}

function parseMarkdownSections(text: string) {
  const sections: { title: string; icon: string; content: string }[] = [];
  const parts = text.split(/^## /gm).filter(Boolean);

  const iconMap: Record<string, string> = {
    "Genel Durum": "overview",
    "Kritik Bulgu": "findings",
    "Risk": "risk",
    "Azaltım": "recommendations",
    "Öncelikli": "action",
  };

  parts.forEach((part) => {
    const lines = part.split("\n");
    const title = lines[0].trim();
    const content = lines.slice(1).join("\n").trim();

    let icon = "overview";
    for (const [key, value] of Object.entries(iconMap)) {
      if (title.includes(key)) {
        icon = value;
        break;
      }
    }

    if (title && content) {
      sections.push({ title, icon, content });
    }
  });

  return sections;
}

function SectionIcon({ type }: { type: string }) {
  const iconClass = "h-5 w-5";
  switch (type) {
    case "overview":
      return <BarChart3 className={`${iconClass} text-blue-400`} />;
    case "findings":
      return <Target className={`${iconClass} text-amber-400`} />;
    case "risk":
      return <AlertTriangle className={`${iconClass} text-red-400`} />;
    case "recommendations":
      return <Lightbulb className={`${iconClass} text-emerald-400`} />;
    case "action":
      return <TrendingDown className={`${iconClass} text-purple-400`} />;
    default:
      return <Brain className={`${iconClass} text-slate-400`} />;
  }
}

function formatContent(content: string) {
  // Basit markdown → JSX
  const lines = content.split("\n");
  const elements: JSX.Element[] = [];

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      elements.push(<div key={i} className="h-2" />);
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const text = trimmed.slice(2);
      elements.push(
        <div key={i} className="flex gap-2 py-1">
          <span className="text-emerald-500 mt-1 shrink-0">&#x2022;</span>
          <span
            className="text-slate-300"
            dangerouslySetInnerHTML={{
              __html: text
                .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>')
                .replace(
                  /(%\d+[\-–]\d+)/g,
                  '<span class="text-emerald-400 font-semibold">$1</span>'
                ),
            }}
          />
        </div>
      );
    } else if (/^\d+\.\s/.test(trimmed)) {
      const num = trimmed.match(/^(\d+)\./)?.[1];
      const text = trimmed.replace(/^\d+\.\s*/, "");
      elements.push(
        <div key={i} className="flex gap-3 py-1.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
            {num}
          </span>
          <span
            className="text-slate-300"
            dangerouslySetInnerHTML={{
              __html: text.replace(
                /\*\*(.*?)\*\*/g,
                '<strong class="text-white">$1</strong>'
              ),
            }}
          />
        </div>
      );
    } else {
      elements.push(
        <p
          key={i}
          className="text-slate-300 leading-relaxed"
          dangerouslySetInnerHTML={{
            __html: trimmed.replace(
              /\*\*(.*?)\*\*/g,
              '<strong class="text-white">$1</strong>'
            ),
          }}
        />
      );
    }
  });

  return <div className="space-y-0.5">{elements}</div>;
}

export default function AnalysisClient() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analysis", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Analiz sırasında hata oluştu");
        return;
      }
      setResult(data);
    } catch {
      setError("Bağlantı hatası. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const sections = result ? parseMarkdownSections(result.analysis) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            AI Durum Analizi
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Yapay zeka destekli emisyon analizi ve azaltım tavsiyeleri
          </p>
        </div>
        <Button
          onClick={runAnalysis}
          disabled={loading}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analiz Ediliyor...
            </>
          ) : result ? (
            <>
              <RefreshCw className="h-4 w-4" />
              Yeniden Analiz Et
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Analizi Başlat
            </>
          )}
        </Button>
      </div>

      {/* Error */}
      {error && (
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
            <p className="text-red-300">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Pre-analysis state */}
      {!result && !loading && !error && (
        <Card className="border-dashed border-slate-700 bg-slate-900/50">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 mb-4">
              <Brain className="h-8 w-8 text-emerald-500" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              Emisyon Verilerinizi Analiz Edin
            </h3>
            <p className="text-slate-400 max-w-md mb-6">
              Yapay zeka, tüm tesis ve emisyon verilerinizi inceleyerek detaylı
              durum analizi, risk değerlendirmesi ve somut azaltım tavsiyeleri
              sunacak.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mb-6">
              {[
                "Durum Değerlendirmesi",
                "Kritik Bulgular",
                "Risk Analizi",
                "Azaltım Tavsiyeleri",
                "Aksiyon Planı",
              ].map((item) => (
                <Badge
                  key={item}
                  variant="secondary"
                  className="bg-slate-800 text-slate-300 border-slate-700"
                >
                  {item}
                </Badge>
              ))}
            </div>
            <Button
              onClick={runAnalysis}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Analizi Başlat
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Loading */}
      {loading && (
        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="relative mb-4">
              <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <Brain className="h-8 w-8 text-emerald-500" />
              </div>
              <div className="absolute -top-1 -right-1 h-4 w-4">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-4 w-4 rounded-full bg-emerald-500" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              Veriler Analiz Ediliyor
            </h3>
            <p className="text-slate-400 text-sm">
              Tüm emisyon verileri, tesis bilgileri ve CBAM raporları
              inceleniyor...
            </p>
            <div className="mt-4 flex gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {result && !loading && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Card className="bg-slate-900/50 border-slate-800">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-slate-500 mb-1">Toplam Emisyon</p>
                <p className="text-xl font-bold text-white">
                  {formatNumber(parseFloat(result.summary.totalEmissions))}
                </p>
                <p className="text-xs text-slate-500">ton CO&#x2082;e</p>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/50 border-slate-800">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-slate-500 mb-1">CBAM Maliyeti</p>
                <p className="text-xl font-bold text-amber-400">
                  {formatCurrency(parseFloat(result.summary.estimatedCbamCost))}
                </p>
                <p className="text-xs text-slate-500">tahmini</p>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/50 border-slate-800">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-slate-500 mb-1">
                  Yıllık Değişim
                </p>
                <p
                  className={`text-xl font-bold ${
                    result.summary.yoyChange === "N/A"
                      ? "text-slate-400"
                      : parseFloat(result.summary.yoyChange) > 0
                      ? "text-red-400"
                      : "text-emerald-400"
                  }`}
                >
                  {result.summary.yoyChange === "N/A"
                    ? "N/A"
                    : `%${result.summary.yoyChange}`}
                </p>
                <p className="text-xs text-slate-500">
                  {result.summary.year - 1} vs {result.summary.year}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-900/50 border-slate-800">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-slate-500 mb-1">Pik Ay</p>
                <p className="text-xl font-bold text-blue-400">
                  {result.summary.peakMonth}
                </p>
                <p className="text-xs text-slate-500">en yüksek emisyon</p>
              </CardContent>
            </Card>
          </div>

          <Separator className="bg-slate-800" />

          {/* AI Analysis Sections */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-emerald-500" />
              <h2 className="text-lg font-semibold text-white">
                AI Analiz Raporu
              </h2>
              <Badge
                variant="secondary"
                className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              >
                Claude AI
              </Badge>
            </div>

            <div className="grid gap-4">
              {sections.map((section, i) => (
                <Card
                  key={i}
                  className="bg-slate-900/50 border-slate-800 overflow-hidden"
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <SectionIcon type={section.icon} />
                      {section.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>{formatContent(section.content)}</CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Disclaimer */}
          <p className="text-xs text-slate-600 text-center py-2">
            Bu analiz yapay zeka tarafından oluşturulmuştur. Kararlarınızı
            desteklemek amacıyla kullanılabilir ancak profesyonel danışmanlık
            yerine geçmez.
          </p>
        </>
      )}
    </div>
  );
}
