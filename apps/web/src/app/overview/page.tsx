import { DashboardShell } from "../../features/dashboard/app-shell";
import { FamilyProtectionHomePage } from "../../features/dashboard/family-pages";

export default function OverviewRoute() {
  return (
    <DashboardShell>
      <FamilyProtectionHomePage />
    </DashboardShell>
  );
}
