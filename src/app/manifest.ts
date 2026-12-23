import type { MetadataRoute } from "next";
import { BRAND_NAME, HOMEPAGE_SEO_DESCRIPTION } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_NAME} — SMM Panel India`,
    short_name: BRAND_NAME,
    description: HOMEPAGE_SEO_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#020b24",
    theme_color: "#020b24",
    icons: [
      {
        src: "/logo.png",
        sizes: "320x320",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
