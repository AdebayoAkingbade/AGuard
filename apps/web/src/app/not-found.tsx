import Link from "next/link";
import { DashboardShell } from "../features/dashboard/app-shell";
import { PageHeader } from "../features/dashboard/app-shell";

export default function NotFound() {
  return (
    <DashboardShell>
      <PageHeader
        eyebrow="Not found"
        subtitle="This route is not part of the AGuard dashboard navigation."
        title="Page not found"
      />
      <section className="panel not-found-panel">
        <p>Use the dashboard navigation to return to a supported control surface.</p>
        <Link className="button-primary link-button" href={{ pathname: "/overview" }}>
          Back to overview
        </Link>
      </section>
    </DashboardShell>
  );
}
