import Link from "next/link";
import { Badge, Card, ExampleBadge, buttonVariants } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/marketplace-types";
import { leadsForRole, listRolesForHiring } from "@/lib/store.mjs";

export default async function AllLeadsPage() {
  const user = await requireUser("hiring");
  const roles = await listRolesForHiring(user.id);
  const first = roles[0];
  const { leads } = first ? await leadsForRole(first.id) : { leads: [] };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl text-landing">Vetted leads</h1>
      <p className="text-sm text-muted">
        Pick a role to rank candidates against it. Showing {first ? first.title : "no roles yet"}.
      </p>
      <div className="flex flex-wrap gap-2">
        {roles.map((role: Role) => (
          <Link
            key={role.id}
            href={`/hire/roles/${role.id}`}
            className={cn(buttonVariants({ variant: role.id === first?.id ? "primary" : "outline", size: "sm" }))}
          >
            {role.title}
          </Link>
        ))}
      </div>
      {leads.map((lead) => {
        const person = lead.user;
        const profile = lead.profile;
        if (!person || !profile) return null;
        return (
        <Card key={person.id} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex gap-2">
              {profile.example ? <ExampleBadge /> : null}
              <Badge tone="brand">{lead.match.score.toFixed(1)} / 5</Badge>
              {lead.application ? <Badge tone="good">Interested</Badge> : null}
            </div>
            <h2 className="mt-1 font-medium">{profile.fullName}</h2>
            <p className="text-sm text-muted">{profile.headline}</p>
          </div>
          <Link
            href={`/hire/leads/${person.id}?role=${first?.id || ""}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Why they fit
          </Link>
        </Card>
        );
      })}
    </div>
  );
}
