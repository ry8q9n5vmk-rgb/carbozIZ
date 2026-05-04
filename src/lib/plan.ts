export type Plan = "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

export interface PlanLimits {
  key: Plan;
  label: string;
  price: string;
  facilityLimit: number; // Infinity for unlimited
  features: {
    aiAnalysis: boolean;
    simulator: boolean;
    apiAccess: boolean;
    dedicatedSupport: boolean;
  };
  badgeColor: string;
}

export const PLANS: Record<Plan, PlanLimits> = {
  STARTER: {
    key: "STARTER",
    label: "Başlangıç",
    price: "₺15.000/ay",
    facilityLimit: 1,
    features: {
      aiAnalysis: false,
      simulator: false,
      apiAccess: false,
      dedicatedSupport: false,
    },
    badgeColor: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
  PROFESSIONAL: {
    key: "PROFESSIONAL",
    label: "Profesyonel",
    price: "₺45.000/ay",
    facilityLimit: 5,
    features: {
      aiAnalysis: true,
      simulator: true,
      apiAccess: false,
      dedicatedSupport: false,
    },
    badgeColor: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  ENTERPRISE: {
    key: "ENTERPRISE",
    label: "Enterprise",
    price: "Özel Fiyat",
    facilityLimit: Infinity,
    features: {
      aiAnalysis: true,
      simulator: true,
      apiAccess: true,
      dedicatedSupport: true,
    },
    badgeColor: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
};

export function getPlan(planKey: string | null | undefined): PlanLimits {
  if (planKey && planKey in PLANS) {
    return PLANS[planKey as Plan];
  }
  return PLANS.STARTER;
}

export function formatFacilityLimit(limit: number): string {
  return limit === Infinity ? "Sınırsız" : `${limit} tesis`;
}
