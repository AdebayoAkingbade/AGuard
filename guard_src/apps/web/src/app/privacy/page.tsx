import { DashboardShell } from "../../features/dashboard/app-shell";
import { PrivacyPage } from "../../features/dashboard/privacy-page";
import { AccountRequired } from "../../features/auth/account-required";

export default function PrivacyRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to manage privacy"
        description="Data export, deletion, and account privacy controls require a verified account."
      >
        <PrivacyPage />
      </AccountRequired>
    </DashboardShell>
  );
}
