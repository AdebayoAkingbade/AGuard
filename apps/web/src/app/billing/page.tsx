import { DashboardShell } from "../../features/dashboard/app-shell";
import { BillingPage } from "../../features/dashboard/customer-pages";
import { AccountRequired } from "../../features/auth/account-required";

export default function BillingRoute() {
  return (
    <DashboardShell>
      <AccountRequired
        title="Sign in to manage billing"
        description="Plans, invoices, and cloud AI usage are tied to your AGuard account."
      >
        <BillingPage />
      </AccountRequired>
    </DashboardShell>
  );
}
