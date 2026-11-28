import { notFound } from "next/navigation";
import { applyAction } from "@/app/actions";
import { Button, Card, ExampleBadge, Badge, TextArea } from "@/components/ui";
import { FitPanel } from "@/components/vetting-panel";
import { requireUser } from "@/lib/auth-server";
import { matchCandidateToRole } from "@/lib/match.mjs";
import type { Application, Role } from "@/lib/marketplace-types";
import { findProfile, loadStore, vettingFor } from "@/lib/store.mjs";

export default async function JobDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ applied?: string; error?: string }>;
}) {
  const user = await requireUser("seeker");
  const { id } = await params;
  const q = await searchParams;
  const store = await loadStore();
  const role = store.roles.find((r: Role) => r.id === id);
  if (!role) notFound();
  const profile = findProfile(store, user.id);
  const vetting = vettingFor(store, user.id);
  const match = profile ? matchCandidateToRole(profile, role) : null;
  const existing = store.applications.find((a: Application) => a.seekerUserId === user.id && a.roleId === role.id);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <article>
        <div className="flex flex-wrap gap-2">
          {role.example ? <ExampleBadge /> : null}
          <Badge>{role.location}</Badge>
        </div>
        <h1 className="mt-3 font-serif text-4xl text-landing">{role.title}</h1>
        <p className="mt-1 text-muted">{role.company}</p>
        <p className="mt-6 text-muted">{role.summary}</p>
        {role.description ? <p className="mt-4 text-sm text-muted">{role.description}</p> : null}
        <h2 className="mt-8 font-medium">Requirements</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          {role.requirements.map((req: string) => <li key={req}>{req}</li>)}
        </ul>
      </article>
      <div className="space-y-4">
        <Card>
          <h2 className="font-medium">Your overlap</h2>
          {match ? <div className="mt-3"><FitPanel match={match} /></div> : (
            <p className="mt-2 text-sm text-muted">Add a profile to see overlap.</p>
          )}
        </Card>
        <Card>
          <h2 className="font-medium">Express interest</h2>
          <p className="mt-2 text-sm text-muted">
            This records interest in the marketplace. It does not submit an application to the employer.
          </p>
          {q.error ? <p className="mt-3 text-sm text-red-800">{q.error}</p> : null}
          {q.applied || existing ? (
            <p className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800">
              Interest recorded{existing?.example ? " (example data)" : ""}.
            </p>
          ) : null}
          {!vetting.vetted ? (
            <p className="mt-3 text-sm text-muted">
              You need a vetted profile before expressing interest. Complete the checks on your profile.
            </p>
          ) : existing ? null : (
            <form action={applyAction} className="mt-4 space-y-3">
              <input type="hidden" name="roleId" value={role.id} />
              <TextArea name="note" label="Note to the hiring manager (optional)" rows={4} />
              <Button type="submit" className="w-full">Express interest</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
