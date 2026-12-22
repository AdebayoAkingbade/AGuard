import { DashboardShell } from "../../features/dashboard/app-shell";
import { ChildrenPage } from "../../features/dashboard/family-pages";
import { AccountRequired } from "../../features/auth/account-required";

export default function ChildrenRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to manage children"
        description="Child profiles and parent-controlled protection require a verified account."
      >
        <ChildrenPage />
      </AccountRequired>
    </DashboardShell>
  );
}
