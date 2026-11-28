import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, ExampleBadge, buttonVariants } from "@/components/ui";
import { FitPanel, VettingPanel } from "@/components/vetting-panel";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import { leadsForRole } from "@/lib/store.mjs";

export default async function RoleLeadsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser("hiring");
  const { id } = await params;
  const { role, leads } = await leadsForRole(id);
  if (!role || role.hiringUserId !== user.id) notFound();

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap gap-2">
          {role.example ? <ExampleBadge /> : null}
          <Badge>{role.location}</Badge>
        </div>
        <h1 className="mt-2 font-serif text-4xl text-landing">{role.title}</h1>
        <p className="text-muted">{role.company}</p>
        <p className="mt-4 max-w-3xl text-sm text-muted">{role.summary}</p>
      </div>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-landing">Vetted leads</h2>
        <p className="text-sm text-muted">
          Only candidates who passed vetting. Ranked by expressed interest, then skill-overlap.
          Unvetted profiles are hidden. Passive matches without skill or title overlap are hidden too.
        </p>
        {leads.length === 0 ? (
          <Card><p className="text-sm text-muted">No vetted candidates overlap this role yet.</p></Card>
        ) : null}
        {leads.map((lead) => {
          const person = lead.user;
          const profile = lead.profile;
          if (!person || !profile) return null;
          return (
          <Card key={person.id} className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div>
              <div className="flex flex-wrap gap-2">
                {profile.example ? <ExampleBadge /> : null}
                {lead.application ? <Badge tone="good">Expressed interest</Badge> : <Badge>Passive match</Badge>}
              </div>
              <h3 className="mt-2 text-xl font-medium">{profile.fullName}</h3>
              <p className="text-sm text-muted">{profile.headline}</p>
              <p className="text-sm text-muted">{profile.location}</p>
              <p className="mt-3 text-sm text-muted">{profile.summary}</p>
              {lead.application?.note ? (
                <p className="mt-3 rounded-lg bg-background px-3 py-2 text-sm">
                  Note: {lead.application.note}
                </p>
              ) : null}
              <Link
                href={`/hire/leads/${person.id}?role=${role.id}`}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}
              >
                Full profile
              </Link>
            </div>
            <div className="space-y-4">
              <FitPanel match={lead.match} />
              <p className="text-xs text-faint">
                Vetting {lead.vetting.score}/{lead.vetting.max} — {lead.vetting.vetted ? "passes the bar" : "should not appear"}
              </p>
            </div>
          </Card>
          );
        })}
      </section>
    </div>
  );
}
