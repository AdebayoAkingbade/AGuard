import { DashboardShell } from "../../features/dashboard/app-shell";
import { DevicesPage } from "../../features/dashboard/family-pages";
import { AccountRequired } from "../../features/auth/account-required";

export default function DevicesRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to manage devices"
        description="Device assignment and revocation require a verified account."
      >
        <DevicesPage />
      </AccountRequired>
    </DashboardShell>
  );
}
