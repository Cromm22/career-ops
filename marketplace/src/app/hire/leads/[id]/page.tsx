import { notFound } from "next/navigation";
import { Badge, Card, ExampleBadge } from "@/components/ui";
import { FitPanel, VettingPanel } from "@/components/vetting-panel";
import { requireUser } from "@/lib/auth-server";
import { matchCandidateToRole } from "@/lib/match.mjs";
import type { Role } from "@/lib/marketplace-types";
import { findProfile, findUserById, leadsForRole, listRolesForHiring, loadStore, vettingFor } from "@/lib/store.mjs";

export default async function LeadDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ role?: string }>;
}) {
  const hiring = await requireUser("hiring");
  const { id } = await params;
  const { role: roleId } = await searchParams;
  const store = await loadStore();
  const user = findUserById(store, id);
  const profile = findProfile(store, id);
  if (!user || user.role !== "seeker" || !profile) notFound();
  const vetting = vettingFor(store, id);
  if (!vetting.vetted) notFound();

  const owned = await listRolesForHiring(hiring.id);
  const role = owned.find((r: Role) => r.id === roleId) || owned[0];
  const match = role ? matchCandidateToRole(profile, role) : null;
  const leadBundle = role ? (await leadsForRole(role.id)).leads.find((l) => l.user?.id === id) : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <article className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {profile.example ? <ExampleBadge /> : null}
          <Badge tone="good">Vetted</Badge>
        </div>
        <h1 className="font-serif text-4xl text-landing">{profile.fullName}</h1>
        <p className="text-muted">{profile.headline}</p>
        <p className="text-sm text-muted">{profile.location}</p>
        <p className="text-muted">{profile.summary}</p>
        <h2 className="pt-4 font-medium">Skills</h2>
        <p className="text-sm text-muted">{(profile.skills || []).join(" · ")}</p>
        <h2 className="pt-2 font-medium">Work history (self-attested)</h2>
        <ul className="space-y-4">
          {(profile.experience || []).map((job: { employer: string; title: string; start?: string; end?: string; bullets?: string[] }) => (
            <li key={`${job.employer}-${job.title}`}>
              <p className="font-medium">{job.title}</p>
              <p className="text-sm text-muted">{job.employer} · {job.start}–{job.end || "present"}</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-muted">
                {(job.bullets || []).map((b) => <li key={b}>{b}</li>)}
              </ul>
            </li>
          ))}
        </ul>
        {leadBundle?.application?.note ? (
          <Card>
            <h2 className="font-medium">Interest note</h2>
            <p className="mt-2 text-sm text-muted">{leadBundle.application.note}</p>
          </Card>
        ) : null}
      </article>
      <div className="space-y-4">
        <VettingPanel vetting={vetting} />
        {role && match ? (
          <Card>
            <h2 className="font-medium">Fit for {role.title}</h2>
            <div className="mt-3"><FitPanel match={match} /></div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
