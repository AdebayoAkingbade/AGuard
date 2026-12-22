import { notFound } from "next/navigation";

interface DashboardFallbackRouteProps {
  params: Promise<{
    slug: string[];
  }>;
}

export default async function DashboardFallbackRoute({ params }: DashboardFallbackRouteProps) {
  await params;
  notFound();
}
