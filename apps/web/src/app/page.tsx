import { DashboardShell } from "../features/dashboard/app-shell";
import { OverviewPage } from "../features/dashboard/overview-page";

export default function HomePage() {
  return (
    <DashboardShell>
      <OverviewPage />
    </DashboardShell>
  );
}
