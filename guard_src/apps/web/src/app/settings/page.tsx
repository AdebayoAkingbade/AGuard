import { DashboardShell } from "../../features/dashboard/app-shell";
import { SettingsPage } from "../../features/dashboard/customer-pages";
import { AccountRequired } from "../../features/auth/account-required";

export default function SettingsRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to manage settings"
        description="Account, security, privacy, notification, device, and integration settings require sign-in."
      >
        <SettingsPage />
      </AccountRequired>
    </DashboardShell>
  );
}
