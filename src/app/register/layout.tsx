import { buildMetadata, SITE_NAME } from "@/lib/seo";

export const metadata = buildMetadata({
  title: `Create Free Account — ${SITE_NAME}`,
  description: `Register on ${SITE_NAME} with mobile OTP or Google Sign-In to start placing wholesale INR SMM orders.`,
  path: "/register",
  noIndex: true,
});

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
