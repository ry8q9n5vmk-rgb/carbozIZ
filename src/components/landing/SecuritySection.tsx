import SecurityInfo from "@/components/security/SecurityInfo";

/**
 * Veri Güvenliği & Gizlilik bölümü — `SecurityInfo` bileşenini "landing"
 * varyantında kullanır. Footer'daki #security linkleri buraya scroll eder.
 */
export function SecuritySection() {
  return (
    <section id="security" className="relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-1/3 left-1/5 h-[400px] w-[400px] rounded-full bg-emerald-500/[0.05] blur-[140px]" />
        <div className="absolute bottom-1/4 right-1/5 h-[400px] w-[400px] rounded-full bg-sky-500/[0.05] blur-[140px]" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SecurityInfo variant="landing" />
      </div>
      <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </section>
  );
}
