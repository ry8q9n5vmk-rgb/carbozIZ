import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlan, type PlanLimits } from "@/lib/plan";
import { Lock, ArrowUpRight } from "lucide-react";

interface PlanGateProps {
  feature: keyof PlanLimits["features"];
  featureLabel: string;
  description: string;
  children: React.ReactNode;
}

export async function PlanGate({ feature, featureLabel, description, children }: PlanGateProps) {
  const session = await getServerSession(authOptions);
  const companyId = (session?.user as { companyId?: string } | undefined)?.companyId;

  if (!companyId) {
    return <>{children}</>;
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { plan: true },
  });
  const plan = getPlan(company?.plan);

  if (plan.features[feature]) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#0F172A]/80 backdrop-blur p-8 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/20">
          <Lock className="h-6 w-6 text-amber-400" />
        </div>
        <h2 className="text-xl font-semibold text-white">{featureLabel}</h2>
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">{description}</p>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 text-xs text-slate-400">
          <span>Mevcut plan:</span>
          <span className={`rounded-md border px-2 py-0.5 font-medium ${plan.badgeColor}`}>
            {plan.label}
          </span>
        </div>
        <div className="mt-6 grid gap-3">
          <Link
            href="/dashboard/settings"
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold py-3 transition-colors"
          >
            Planı Yükselt
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Satış ekibiyle konuş
          </Link>
        </div>
      </div>
    </div>
  );
}
