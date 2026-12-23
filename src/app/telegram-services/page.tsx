import { buildGuideMetadata, LandingGuideServer } from "@/components/LandingGuideServer";

export const dynamic = "force-dynamic";
export const metadata = buildGuideMetadata("telegram-services");

export default function TelegramServicesPage() {
  return <LandingGuideServer slug="telegram-services" />;
}
