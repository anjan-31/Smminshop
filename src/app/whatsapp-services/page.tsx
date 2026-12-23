import { buildGuideMetadata, LandingGuideServer } from "@/components/LandingGuideServer";

export const dynamic = "force-dynamic";
export const metadata = buildGuideMetadata("whatsapp-services");

export default function WhatsappServicesPage() {
  return <LandingGuideServer slug="whatsapp-services" />;
}
