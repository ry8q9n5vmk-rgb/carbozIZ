import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { Hero } from "@/components/landing/Hero";
import { WhyImportant } from "@/components/landing/WhyImportant";
import { Features } from "@/components/landing/Features";
import { SectorsCovered } from "@/components/landing/SectorsCovered";
import { HospitalityPreview } from "@/components/landing/HospitalityPreview";
import { Pricing } from "@/components/landing/Pricing";
import { TrustBar } from "@/components/landing/TrustBar";
import { SecuritySection } from "@/components/landing/SecuritySection";
import { LandingCta } from "@/components/landing/LandingCta";
import { LandingFooter } from "@/components/landing/LandingFooter";

/**
 * Landing sayfası — server component orchestrator.
 *
 * Tek sorumluluk: session'dan auth durumunu çıkar, ilgili bölüm
 * component'lerine `isAuthed` flag'ini geçir. İçerik bölüm bölüm
 * `src/components/landing/` altında.
 */
export default async function LandingPage() {
  const session = await getServerSession(authOptions);
  const isAuthed = !!session?.user;

  return (
    <div className="min-h-screen bg-[#0A1628] text-white noise-bg">
      <LandingHeader isAuthed={isAuthed} />
      <Hero isAuthed={isAuthed} />
      <WhyImportant />
      <Features />
      <SectorsCovered />
      <HospitalityPreview />
      <Pricing />
      <TrustBar />
      <SecuritySection />
      <LandingCta isAuthed={isAuthed} />
      <LandingFooter />
    </div>
  );
}
