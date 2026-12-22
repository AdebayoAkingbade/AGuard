import { DashboardShell } from "../../features/dashboard/app-shell";
import { ShieldPage } from "../../features/dashboard/customer-pages";

export default function ShieldRoute() {
  return (
    <DashboardShell>
      <ShieldPage />
    </DashboardShell>
  );
}
