import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPlatformCatalogSnapshot } from "@/lib/catalog";
import { SERVICE_LANDING_GUIDES } from "@/lib/landingGuidesData";
import { buildMetadata } from "@/lib/seo";
import { LandingGuideView } from "./LandingGuideView";

export function buildGuideMetadata(slug: string): Metadata {
  const guide = SERVICE_LANDING_GUIDES[slug];
  if (!guide) {
    return buildMetadata({
      title: "Service Guide Not Found",
      description: "Requested social media service guide was not found.",
      path: `/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: guide.seoTitle,
    description: guide.metaDescription,
    path: `/${guide.slug}`,
    keywords: guide.keywords,
  });
}

export async function LandingGuideServer({ slug }: { slug: string }) {
  const guide = SERVICE_LANDING_GUIDES[slug];
  if (!guide) notFound();

  const snapshot = await getPlatformCatalogSnapshot(
    guide.platform,
    guide.filterPattern
  );

  return (
    <LandingGuideView
      guide={guide}
      totalCount={snapshot.totalCount}
      minRate={snapshot.minRate}
      topServices={snapshot.topServices}
    />
  );
}
