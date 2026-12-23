import { buildGuideMetadata, LandingGuideServer } from "@/components/LandingGuideServer";

export const dynamic = "force-dynamic";
export const metadata = buildGuideMetadata("instagram-services");

export default function InstagramServicesPage() {
  return <LandingGuideServer slug="instagram-services" />;
}
