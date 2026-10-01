import { DashboardShell } from "../../features/dashboard/app-shell";
import { ActivityPage } from "../../features/dashboard/customer-pages";
import { AccountRequired } from "../../features/auth/account-required";

export default function ActivityRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to see activity"
        description="Protection history belongs to your account and is only shown after sign-in."
      >
        <ActivityPage />
      </AccountRequired>
    </DashboardShell>
  );
}
