import { saveProfileAction } from "@/app/actions";
import { Button, Card, Field, TextArea, ExampleBadge } from "@/components/ui";
import { VettingPanel } from "@/components/vetting-panel";
import { requireUser } from "@/lib/auth-server";
import { emptyProfile, findProfile, loadStore, vettingFor } from "@/lib/store.mjs";

function joinList(value: unknown) {
  return Array.isArray(value) ? value.join(", ") : "";
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await requireUser("seeker");
  const store = await loadStore();
  const profile = findProfile(store, user.id) || emptyProfile(user.id);
  const vetting = vettingFor(store, user.id);
  const q = await searchParams;
  const jobs = [...(profile.experience || []), {}, {}, {}].slice(0, 3);

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-4">
        <h1 className="font-serif text-4xl text-landing">Profile</h1>
        {profile.example ? <ExampleBadge /> : null}
        <p className="text-sm text-muted">
          Fields map onto the career-ops CV shape (summary, experience, skills) so matching can reuse
          the same classifier. Claims you type are yours; we do not invent them.
        </p>
        <VettingPanel vetting={vetting} showCtas />
      </div>
      <Card>
        {q.saved ? (
          <p className="mb-4 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800">Saved.</p>
        ) : null}
        <form action={saveProfileAction} className="space-y-4">
          <Field label="Full name" name="fullName" defaultValue={profile.fullName} required />
          <Field label="Headline" name="headline" defaultValue={profile.headline} placeholder="e.g. ML platform engineer" />
          <Field label="Location" name="location" defaultValue={profile.location} />
          <Field label="LinkedIn URL" name="linkedin" defaultValue={profile.linkedin} placeholder="https://linkedin.com/in/…" />
          <Field label="GitHub URL" name="github" defaultValue={profile.github} />
          <TextArea
            label="Summary (80+ characters for the completeness check)"
            name="summary"
            defaultValue={profile.summary}
            rows={5}
          />
          <Field
            label="Skills (comma-separated)"
            name="skills"
            defaultValue={joinList(profile.skills)}
            placeholder="Python, Kubernetes, SQL"
          />
          <Field
            label="Target roles (comma-separated)"
            name="targetRoles"
            defaultValue={joinList(profile.targetRoles)}
            placeholder="Senior ML Engineer, Applied AI Engineer"
          />
          <div className="space-y-6">
            <h2 className="font-medium">Work history (self-attested)</h2>
            {jobs.map((job: { employer?: string; title?: string; location?: string; start?: string; end?: string; bullets?: string[] }, i: number) => (
              <div key={i} className="space-y-3 rounded-xl border border-border p-3">
                <p className="text-xs uppercase tracking-wide text-faint">Role {i + 1}</p>
                <Field label="Employer" name={`exp-${i}-employer`} defaultValue={job.employer || ""} />
                <Field label="Title" name={`exp-${i}-title`} defaultValue={job.title || ""} />
                <Field label="Location" name={`exp-${i}-location`} defaultValue={job.location || ""} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Start" name={`exp-${i}-start`} defaultValue={job.start || ""} placeholder="2020" />
                  <Field label="End" name={`exp-${i}-end`} defaultValue={job.end || ""} placeholder="present" />
                </div>
                <TextArea
                  label="Responsibilities (one per line)"
                  name={`exp-${i}-bullets`}
                  defaultValue={(job.bullets || []).join("\n")}
                  rows={3}
                />
              </div>
            ))}
          </div>
          <Button type="submit">Save profile</Button>
        </form>
      </Card>
    </div>
  );
}
