import { PlanGate } from "@/components/dashboard/PlanGate";
import AnalysisClient from "./AnalysisClient";

export default function AnalysisPage() {
  return (
    <PlanGate
      feature="aiAnalysis"
      featureLabel="AI Analiz Profesyonel Plan'a Özel"
      description="Yapay zeka destekli emisyon analizi, risk değerlendirmesi ve azaltım önerilerine erişmek için planınızı yükseltin."
    >
      <AnalysisClient />
    </PlanGate>
  );
}
