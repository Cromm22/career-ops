import Link from "next/link";
import { redirect } from "next/navigation";
import { tailorSelectedAction } from "@/app/actions";
import { Button, Card, ExampleBadge, Badge } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";
import { onboardingComplete } from "@/lib/onboarding.mjs";
import { rankRolesForSeeker } from "@/lib/rank.mjs";
import { findProfile, listOpenRoles, loadStore } from "@/lib/store.mjs";
import { llmConfigured } from "@/lib/tailor.mjs";

export default async function TailorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; done?: string }>;
}) {
  const user = await requireUser();
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  if (!profile || !onboardingComplete(profile)) {
    redirect(`/seeker/onboard?step=${Math.max(1, Number(profile?.onboardingStep) || 1)}`);
  }
  const params = await searchParams;
  const roles = await listOpenRoles();
  const ranked = rankRolesForSeeker(profile, roles);
  const drafts = (profile?.tailored || {}) as Record<
    string,
    { markdown: string; method: string; at?: string; roleTitle?: string; company?: string }
  >;
  const hasLlm = llmConfigured();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-4xl text-landing">Want me to tailor your resume now?</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Check the roles you want a draft for. Each draft only reorders, rephrases, and
          emphasizes content that is already in your uploaded CV. Missing skills are listed,
          not invented. Download as markdown.
        </p>
        {hasLlm ? (
          <p className="mt-2 text-sm text-muted">An LLM key is configured, so drafts may be rephrased.</p>
        ) : (
          <p className="mt-2 text-sm text-muted">
            No LLM key is configured, so drafts are a deterministic reorder of bullets and skills by overlap with the posting. Set <code>OPENAI_API_KEY</code>, <code>ANTHROPIC_API_KEY</code>, or <code>VETTD_LLM_KEY</code> to enable rephrasing.
          </p>
        )}
      </div>

      {params.error ? (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-800">{params.error}</p>
      ) : null}

      <Card>
        <form action={tailorSelectedAction} className="space-y-4">
          {ranked.length === 0 ? (
            <p className="text-sm text-muted">No scored roles to tailor yet.</p>
          ) : (
            <ul className="space-y-3">
              {ranked.map((row) => (
                <li key={row.role.id} className="rounded-xl border border-border bg-background p-3">
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" name="roleId" value={row.role.id} className="mt-1" />
                    <span>
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{row.role.title}</span>
                        {row.role.example ? <ExampleBadge /> : null}
                        <Badge tone="muted">{row.match.score.toFixed(1)} / 5 skill-overlap</Badge>
                      </span>
                      <span className="mt-0.5 block text-muted">{row.role.company}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <Button type="submit" disabled={ranked.length === 0}>Write drafts</Button>
        </form>
      </Card>

      {Object.keys(drafts).length > 0 ? (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl text-landing">Your drafts</h2>
          {params.done ? <p className="text-sm text-muted">Drafts updated.</p> : null}
          {Object.entries(drafts).map(([roleId, draft]) => (
            <Card key={roleId}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-medium">{draft.roleTitle || roleId}</h3>
                <p className="text-xs text-faint">
                  {draft.method === "llm" ? "LLM rephrase of your CV" : "Deterministic reorder"} · {draft.company}
                </p>
              </div>
              <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-background p-3 text-xs">
                {draft.markdown}
              </pre>
              <a
                href={`/seeker/tailor/download?roleId=${encodeURIComponent(roleId)}`}
                className="mt-3 inline-block text-sm text-brand-text underline"
              >
                Download markdown
              </a>
            </Card>
          ))}
        </section>
      ) : null}

      <p className="text-sm">
        <Link href="/seeker/results" className="text-brand-text underline">Back to scored roles</Link>
      </p>
    </div>
  );
}
