import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, ExampleBadge, Badge, buttonVariants } from "@/components/ui";
import { ScoreCard } from "@/components/score-card";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import { onboardingComplete } from "@/lib/onboarding.mjs";
import { rankRolesForSeeker } from "@/lib/rank.mjs";
import { findProfile, listOpenRoles, loadStore } from "@/lib/store.mjs";

export default async function ResultsPage() {
  const user = await requireUser();
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  if (!profile || !onboardingComplete(profile)) {
    redirect(`/seeker/onboard?step=${Math.max(1, Number(profile?.onboardingStep) || 1)}`);
  }
  const roles = await listOpenRoles();
  const ranked = rankRolesForSeeker(profile, roles);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted">Signed in as {user.email}</p>
        <h1 className="font-serif text-4xl text-landing">Roles scored against your CV</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Each number is skill-overlap from a classifier over your uploaded CV and the posting.
          It is not a guessed match percentage. Roles on your avoid list, or below a stated
          comp floor, are omitted when the posting actually has that data.
        </p>
      </div>
      {ranked.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No roles passed your filters. Try clearing an avoid tag or widening location.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {ranked.map((row) => (
            <Card key={row.role.id}>
              <div className="flex flex-wrap items-center gap-2">
                {row.role.example ? <ExampleBadge /> : null}
                <Badge tone="muted">{row.role.location}</Badge>
                {row.role.workMode ? <Badge tone="info">{row.role.workMode}</Badge> : null}
              </div>
              <h2 className="mt-2 font-medium">{row.role.title}</h2>
              <p className="text-sm text-muted">{row.role.company}</p>
              {row.role.summary ? <p className="mt-2 text-sm text-muted">{row.role.summary}</p> : null}
              <div className="mt-4">
                <ScoreCard match={row.match} extraReasons={row.reasons} />
              </div>
            </Card>
          ))}
        </div>
      )}
      <Card>
        <h2 className="font-serif text-2xl text-landing">Want me to tailor your resume now?</h2>
        <p className="mt-2 text-sm text-muted">
          Pick roles on the next screen. Drafts only reorder, rephrase, and emphasize what is already in your CV.
        </p>
        <Link href="/seeker/tailor" className={cn(buttonVariants(), "mt-4")}>Choose roles to tailor</Link>
      </Card>
    </div>
  );
}
