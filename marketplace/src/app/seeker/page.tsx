import Link from "next/link";
import { ExampleBadge, Badge, Card, buttonVariants } from "@/components/ui";
import { FitPanel, VettingPanel } from "@/components/vetting-panel";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import { matchCandidateToRole } from "@/lib/match.mjs";
import type { MatchResult, Role } from "@/lib/marketplace-types";
import { findProfile, listOpenRoles, loadStore, vettingFor } from "@/lib/store.mjs";

export default async function SeekerHome() {
  const user = await requireUser("seeker");
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  const vetting = vettingFor(store, user.id);
  const roles = await listOpenRoles();
  const ranked = profile
    ? roles
      .map((role: Role) => ({ role, match: matchCandidateToRole(profile, role) }))
      .sort((a: { match: MatchResult }, b: { match: MatchResult }) => b.match.score - a.match.score)
      .slice(0, 3)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted">Signed in as {user.email}</p>
        <h1 className="font-serif text-4xl text-landing">Your search</h1>
      </div>
      <VettingPanel vetting={vetting} showCtas />
      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="font-serif text-2xl text-landing">Roles with the strongest overlap</h2>
          <Link href="/seeker/jobs" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            Browse all
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {ranked.map(({ role, match }: { role: Role; match: MatchResult }) => (
            <Card key={role.id}>
              <div className="flex flex-wrap gap-2">
                {role.example ? <ExampleBadge /> : null}
                <Badge tone="muted">{role.location}</Badge>
              </div>
              <h3 className="mt-2 font-medium">{role.title}</h3>
              <p className="text-sm text-muted">{role.company}</p>
              <div className="mt-3">
                <FitPanel match={match} />
              </div>
              <Link href={`/seeker/jobs/${role.id}`} className={cn(buttonVariants({ size: "sm" }), "mt-4")}>
                View role
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
