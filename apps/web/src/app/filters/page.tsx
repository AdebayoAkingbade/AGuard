import { DashboardShell } from "../../features/dashboard/app-shell";
import { FilterRulesDashboard } from "../../features/filter-rules/filter-rules-dashboard";

export default function FiltersRoute() {
  return (
    <DashboardShell>
      <FilterRulesDashboard />
    </DashboardShell>
  );
}
