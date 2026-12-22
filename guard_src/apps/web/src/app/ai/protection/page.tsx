import { DashboardShell } from "../../../features/dashboard/app-shell";
import { AiProtectionPage } from "../../../features/dashboard/customer-pages";

export default function AiProtectionRoute() {
  return (
    <DashboardShell>
      <AiProtectionPage />
    </DashboardShell>
  );
}
