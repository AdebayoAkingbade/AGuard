import { DashboardShell } from "../../features/dashboard/app-shell";
import { FamilyProtectionHomePage } from "../../features/dashboard/family-pages";

export default function ProtectionRoute() {
  return (
    <DashboardShell>
      <FamilyProtectionHomePage />
    </DashboardShell>
  );
}
