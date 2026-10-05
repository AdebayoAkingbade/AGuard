import { DashboardShell } from "../features/dashboard/app-shell";
import { FamilyProtectionHomePage } from "../features/dashboard/family-pages";

export default function HomePage() {
  return (
    <DashboardShell>
      <FamilyProtectionHomePage />
    </DashboardShell>
  );
}
