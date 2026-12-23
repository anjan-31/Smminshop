import { buildGuideMetadata, LandingGuideServer } from "@/components/LandingGuideServer";

export const dynamic = "force-dynamic";
export const metadata = buildGuideMetadata("facebook-services");

export default function FacebookServicesPage() {
  return <LandingGuideServer slug="facebook-services" />;
}
