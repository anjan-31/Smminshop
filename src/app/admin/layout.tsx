import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Admin Console",
  description: "Administrative management console for AS IndSmm.",
  path: "/admin",
  noIndex: true,
});

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
