import { buildGuideMetadata, LandingGuideServer } from "@/components/LandingGuideServer";

export const dynamic = "force-dynamic";
export const metadata = buildGuideMetadata("tiktok-services");

export default function TiktokServicesPage() {
  return <LandingGuideServer slug="tiktok-services" />;
}
