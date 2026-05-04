import { PlanGate } from "@/components/dashboard/PlanGate";
import SimulatorClient from "./SimulatorClient";

export default function SimulatorPage() {
  return (
    <PlanGate
      feature="simulator"
      featureLabel="Maliyet Simülatörü Profesyonel Plan'a Özel"
      description="Farklı senaryolarda CBAM maliyetlerinizi öngörmek için Profesyonel veya Enterprise plana yükseltin."
    >
      <SimulatorClient />
    </PlanGate>
  );
}
