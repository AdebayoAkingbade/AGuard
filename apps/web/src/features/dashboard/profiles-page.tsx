"use client";

import { CheckCircle2, Focus, Plus, ShieldCheck, SlidersHorizontal, UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader, StatusPill } from "./app-shell";

interface ProtectionProfile {
  id: string;
  name: string;
  description: string;
  active: boolean;
  icon: ReactNode;
  status: string;
  coverageAreas: string[];
}

const profiles: ProtectionProfile[] = [
  {
    id: "personal",
    name: "Personal",
    description: "Balanced day-to-day protection for your own browsing.",
    active: true,
    icon: <ShieldCheck size={18} aria-hidden="true" />,
    status: "Active",
    coverageAreas: ["People", "Topics", "Keywords", "Websites", "Hashtags", "AI signals"],
  },
  {
    id: "focus",
    name: "Focus",
    description: "A quieter profile for minimizing distractions.",
    active: false,
    icon: <Focus size={18} aria-hidden="true" />,
    status: "Ready to set up",
    coverageAreas: ["Keywords", "Websites", "Topics"],
  },
  {
    id: "family",
    name: "Family",
    description: "Family-safe protection for children and shared devices.",
    active: false,
    icon: <UsersRound size={18} aria-hidden="true" />,
    status: "Set up family protection",
    coverageAreas: ["Age-aware filters", "Devices", "Requests"],
  },
];

export function ProfilesPage() {
  return (
    <>
      <PageHeader
        actions={
          <button className="button-secondary" disabled type="button">
            <Plus size={16} aria-hidden="true" />
            Create profile
          </button>
        }
        eyebrow="Protection"
        subtitle="Profiles let you switch between protection goals without rebuilding your filters."
        title="Protection Profiles"
      />

      <section className="profile-grid" aria-label="Protection profiles">
        {profiles.map((profile) => (
          <article className="profile-card" key={profile.id}>
            <div className="profile-card-header">
              <span className="summary-icon calm">{profile.icon}</span>
              <div>
                <h2>{profile.name}</h2>
                <p>{profile.description}</p>
              </div>
              <StatusPill tone={profile.active ? "success" : "neutral"}>
                {profile.active ? <CheckCircle2 size={15} aria-hidden="true" /> : null}
                {profile.status}
              </StatusPill>
            </div>

            <div className="profile-tags" aria-label={`${profile.name} coverage`}>
              {profile.coverageAreas.map((area) => (
                <span key={area}>{area}</span>
              ))}
            </div>

            <div className="profile-actions">
              <button className="button-secondary" disabled={!profile.active} type="button">
                <SlidersHorizontal size={16} aria-hidden="true" />
                Manage
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="notice-panel">
        Personal protection is active now. Additional profiles will become available as account
        profile management rolls out.
      </section>
    </>
  );
}
