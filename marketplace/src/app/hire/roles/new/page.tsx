import { createRoleAction } from "@/app/actions";
import { Button, Card, Field, TextArea } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";

export default async function NewRolePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser("hiring");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-serif text-4xl text-landing">Post a role</h1>
      <p className="text-sm text-muted">
        Put skills on their own lines under requirements so <code>extractJdSkills()</code> can read them.
        This listing stays on this machine.
      </p>
      <Card>
        {error ? <p className="mb-4 text-sm text-red-800">{error}</p> : null}
        <form action={createRoleAction} className="space-y-4">
          <Field label="Job title" name="title" required placeholder="Senior ML Platform Engineer" />
          <Field label="Company" name="company" required placeholder="Northwind Labs" />
          <Field label="Location" name="location" placeholder="Austin, TX or remote" />
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Work mode</span>
            <select name="workMode" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
              <option value="unspecified">Unspecified</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="on-site">On-site</option>
            </select>
          </label>
          <TextArea label="Short summary" name="summary" rows={3} />
          <TextArea label="Description" name="description" rows={5} />
          <TextArea
            label="Requirements (one per line)"
            name="requirements"
            rows={6}
            hint="Example: Python, Kubernetes, AWS — one skill or requirement per line."
          />
          <Button type="submit">Publish role</Button>
        </form>
      </Card>
    </div>
  );
}
