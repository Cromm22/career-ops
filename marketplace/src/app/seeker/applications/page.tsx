import Link from "next/link";
import { Card, ExampleBadge, Badge, buttonVariants } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";
import type { Application, Role } from "@/lib/marketplace-types";
import { applicationsForSeeker } from "@/lib/store.mjs";

export default async function ApplicationsPage() {
  const user = await requireUser("seeker");
  const rows = await applicationsForSeeker(user.id);
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl text-landing">Interest you sent</h1>
      <p className="text-sm text-muted">
        Recorded in this marketplace only. Nothing was submitted to an employer ATS.
      </p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No interest recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((row: Application & { role: Role | null }) => (
            <Card key={row.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex gap-2">
                  {row.example || row.role?.example ? <ExampleBadge /> : null}
                  <Badge>{row.status}</Badge>
                </div>
                <h2 className="mt-1 font-medium">{row.role?.title || "Unknown role"}</h2>
                <p className="text-sm text-muted">{row.role?.company}</p>
                {row.note ? <p className="mt-2 text-sm text-muted">{row.note}</p> : null}
              </div>
              {row.role ? (
                <Link href={`/seeker/jobs/${row.role.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                  Open
                </Link>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
