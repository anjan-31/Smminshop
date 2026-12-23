import { buildMetadata, SITE_NAME } from "@/lib/seo";

export const metadata = buildMetadata({
  title: `Sign In — ${SITE_NAME}`,
  description: `Sign in to your ${SITE_NAME} workspace to place SMM orders, manage funds, and access Reseller API.`,
  path: "/login",
  noIndex: true,
});

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
