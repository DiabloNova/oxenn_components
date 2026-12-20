import type { Metadata } from "next";
import KestrelDashboard from "@/components/ui/kestrel-marketing-dashboard";

export const metadata: Metadata = {
  title: "Kestrel Marketing Dashboard",
  description:
    "An interactive marketing analytics dashboard with realtime KPIs, trends, leads, paid ads, social media, data sources, and settings.",
};

export default function KestrelMarketingDashboardPage() {
  return (
    <main className="min-h-screen">
      <KestrelDashboard
        accent="#1d62de"
        workspace="Kestrel Studio"
        userName="Maya Lind"
        live
        theme="light"
      />
    </main>
  );
}
