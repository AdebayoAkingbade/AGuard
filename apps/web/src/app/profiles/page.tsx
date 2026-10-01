import { DashboardShell } from "../../features/dashboard/app-shell";
import { ProfilesPage } from "../../features/dashboard/profiles-page";
import { AccountRequired } from "../../features/auth/account-required";

export default function ProfilesRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to manage profiles"
        description="Profiles sync protection goals across your account and future devices."
      >
        <ProfilesPage />
      </AccountRequired>
    </DashboardShell>
  );
}
