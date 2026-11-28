import Link from "next/link";
import { Badge, Card, ExampleBadge, buttonVariants } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/marketplace-types";
import { leadsForRole, listRolesForHiring } from "@/lib/store.mjs";

export default async function HireHome() {
  const user = await requireUser("hiring");
  const roles = await listRolesForHiring(user.id);
  const cards = await Promise.all(roles.map(async (role: Role) => {
    const { leads } = await leadsForRole(role.id);
    return { role, leads, interested: leads.filter((l) => l.application).length };
  }));
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Signed in as {user.email}</p>
          <h1 className="font-serif text-4xl text-landing">Hiring inbox</h1>
        </div>
        <Link href="/hire/roles/new" className={cn(buttonVariants())}>Post a role</Link>
      </div>
      <p className="max-w-2xl text-sm text-muted">
        Leads are candidates who passed vetting. Fit is skill-overlap from career-ops
        classifiers, with the reasons shown. Example people are labeled.
      </p>
      {cards.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No roles yet. Post one to see vetted leads.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {cards.map(({ role, leads, interested }) => {
            return (
              <Card key={role.id} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex gap-2">
                    {role.example ? <ExampleBadge /> : null}
                    <Badge>{leads.length} vetted lead{leads.length === 1 ? "" : "s"}</Badge>
                    <Badge tone="info">{interested} expressed interest</Badge>
                  </div>
                  <h2 className="mt-1 text-lg font-medium">
                    <Link href={`/hire/roles/${role.id}`} className="hover:text-brand-text">{role.title}</Link>
                  </h2>
                  <p className="text-sm text-muted">{role.company} · {role.location}</p>
                </div>
                <Link href={`/hire/roles/${role.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                  View leads
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
