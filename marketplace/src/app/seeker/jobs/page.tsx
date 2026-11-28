import Link from "next/link";
import { ExampleBadge, Badge, Card, buttonVariants } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import { matchCandidateToRole } from "@/lib/match.mjs";
import type { Role } from "@/lib/marketplace-types";
import { findProfile, listOpenRoles, loadStore } from "@/lib/store.mjs";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser("seeker");
  const { q = "" } = await searchParams;
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  const query = q.trim().toLowerCase();
  const roles = (await listOpenRoles())
    .filter((role: Role) => {
      if (!query) return true;
      const hay = `${role.title} ${role.company} ${role.location} ${role.summary}`.toLowerCase();
      return hay.includes(query);
    })
    .sort((a: Role, b: Role) => {
      if (!profile) return 0;
      return matchCandidateToRole(profile, b).score - matchCandidateToRole(profile, a).score;
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl text-landing">Open roles</h1>
        <p className="mt-2 text-sm text-muted">
          Scores are skill-overlap from career-ops <code>jd-skill-gap.mjs</code>, not a full evaluation.
          Example postings are marked.
        </p>
      </div>
      <form className="flex gap-2" action="/seeker/jobs" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search title, company, location"
          className="w-full max-w-md rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-brand/40 focus:ring-2"
        />
        <button type="submit" className={cn(buttonVariants({ variant: "outline" }))}>Search</button>
      </form>
      <div className="space-y-3">
        {roles.length === 0 ? (
          <p className="text-sm text-muted">No roles match that search.</p>
        ) : null}
        {roles.map((role: Role) => {
          const match = profile ? matchCandidateToRole(profile, role) : null;
          return (
            <Card key={role.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap gap-2">
                  {role.example ? <ExampleBadge /> : null}
                  <Badge>{role.workMode}</Badge>
                </div>
                <h2 className="mt-1 text-lg font-medium">{role.title}</h2>
                <p className="text-sm text-muted">{role.company} · {role.location}</p>
                <p className="mt-1 text-sm text-muted">{role.summary}</p>
              </div>
              <div className="shrink-0 text-right">
                {match ? (
                  <p className="font-serif text-2xl text-landing">{match.score.toFixed(1)}<span className="text-sm text-muted"> / 5</span></p>
                ) : null}
                <Link href={`/seeker/jobs/${role.id}`} className={cn(buttonVariants({ size: "sm" }), "mt-2")}>
                  Details
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
