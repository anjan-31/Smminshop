import { buildGuideMetadata, LandingGuideServer } from "@/components/LandingGuideServer";

export const dynamic = "force-dynamic";
export const metadata = buildGuideMetadata("youtube-services");

export default function YoutubeServicesPage() {
  return <LandingGuideServer slug="youtube-services" />;
}
