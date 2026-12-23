import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Client Dashboard",
  description: "Manage SMM orders, INR wallet deposits, tickets, and API keys.",
  path: "/dashboard",
  noIndex: true,
});

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
