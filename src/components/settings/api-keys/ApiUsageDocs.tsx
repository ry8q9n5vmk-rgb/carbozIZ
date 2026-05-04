"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * "Hızlı Başlangıç" — webhook URL + örnek payload + cURL örneği. Hepsinde
 * kopyalama butonu var; kopyalama feedback'i 1.5 saniye sonra resetlenir.
 *
 * Bu component sadece görsel/copy-paste yardımcısı; iş mantığı yok.
 */

const SAMPLE_PAYLOAD = `{
  "emissions": [
    {
      "date": "2026-03-15",
      "facilityName": "İzmir Çelik Tesisi",
      "category": "NATURAL_GAS",
      "scope": "SCOPE_1",
      "quantity": 1250.5,
      "unit": "M3",
      "emissionFactor": 2.02,
      "referenceDoc": "INV-2026-0042"
    }
  ]
}`;

type CopyKey = "url" | "payload" | "curl";

export function ApiUsageDocs() {
  const [copied, setCopied] = useState<CopyKey | null>(null);

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/v1/erp/sync/emissions`
      : "/api/v1/erp/sync/emissions";

  const curlSnippet = `curl -X POST ${webhookUrl} \\
  -H "Content-Type: application/json" \\
  -H "X-Carboniz-Api-Key: ck_live_…" \\
  -d '${SAMPLE_PAYLOAD.replace(/\n\s*/g, " ")}'`;

  const copy = async (value: string, kind: CopyKey) => {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0F172A] p-5">
      <h3 className="text-white font-semibold mb-3">Hızlı Başlangıç</h3>

      <div className="space-y-4">
        <CopyableBlock
          label="Webhook URL"
          copied={copied === "url"}
          onCopy={() => copy(webhookUrl, "url")}
        >
          <code className="block w-full rounded-md bg-[#0B1424] border border-white/[0.04] px-3 py-2 text-xs font-mono text-emerald-300 break-all">
            {webhookUrl}
          </code>
        </CopyableBlock>

        <CopyableBlock
          label="Örnek Payload"
          copied={copied === "payload"}
          onCopy={() => copy(SAMPLE_PAYLOAD, "payload")}
        >
          <pre className="w-full overflow-x-auto rounded-md bg-[#0B1424] border border-white/[0.04] px-3 py-2 text-[11px] font-mono text-slate-300">
            {SAMPLE_PAYLOAD}
          </pre>
        </CopyableBlock>

        <CopyableBlock
          label="Örnek cURL"
          copied={copied === "curl"}
          onCopy={() => copy(curlSnippet, "curl")}
        >
          <pre className="w-full overflow-x-auto rounded-md bg-[#0B1424] border border-white/[0.04] px-3 py-2 text-[11px] font-mono text-slate-300">
            {curlSnippet}
          </pre>
        </CopyableBlock>
      </div>
    </div>
  );
}

function CopyableBlock({
  label,
  copied,
  onCopy,
  children,
}: {
  label: string;
  copied: boolean;
  onCopy: () => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-xs text-slate-400">{label}</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 text-[11px] text-slate-400 hover:text-white"
          onClick={onCopy}
        >
          {copied ? "Kopyalandı" : "Kopyala"}
        </Button>
      </div>
      {children}
    </div>
  );
}
