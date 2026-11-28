import Link from "next/link";
import { Badge, Card, buttonVariants } from "@/components/ui";
import { cn } from "@/lib/cn";

type Vetting = {
  vetted: boolean;
  score: number;
  max: number;
  methodology: string;
  checks: Array<{
    id: string;
    label: string;
    passed: boolean;
    required: boolean;
    detail: string;
    honestNote: string;
  }>;
};

export function VettingPanel({
  vetting,
  showCtas = false,
}: {
  vetting: Vetting;
  showCtas?: boolean;
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-serif text-2xl text-landing">Vetting</h2>
        <Badge tone={vetting.vetted ? "good" : "warn"}>
          {vetting.vetted ? "Vetted" : "Not yet vetted"}
        </Badge>
        <span className="text-sm text-muted">{vetting.score}/{vetting.max} checks</span>
      </div>
      <p className="mt-2 text-sm text-muted">{vetting.methodology}</p>
      <ul className="mt-4 space-y-3">
        {vetting.checks.map((check) => (
          <li key={check.id} className="rounded-xl border border-border bg-background p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={check.passed ? "good" : "muted"}>{check.passed ? "Pass" : "Open"}</Badge>
              <span className="font-medium">{check.label}</span>
              {check.required ? <Badge>Required</Badge> : <Badge tone="info">Optional</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted">{check.detail}</p>
            <p className="mt-1 text-xs text-faint">{check.honestNote}</p>
          </li>
        ))}
      </ul>
      {showCtas ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/seeker/profile" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Edit profile
          </Link>
          <Link href="/seeker/assess" className={cn(buttonVariants({ size: "sm" }))}>
            Take skills check
          </Link>
        </div>
      ) : null}
    </Card>
  );
}

export function FitPanel({
  match,
}: {
  match: {
    score: number;
    covered: number;
    total: number;
    reasons: string[];
    caveats: string[];
    gaps: { existing: string[]; supportedByResume: string[]; gap: string[] };
    methodology: string;
  };
}) {
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-serif text-3xl text-landing">{match.score.toFixed(1)}</span>
        <span className="text-sm text-muted">/ 5 skill-overlap</span>
      </div>
      <p className="mt-1 text-xs text-faint">{match.methodology}</p>
      {match.total > 0 ? (
        <p className="mt-2 text-sm text-muted">
          {match.covered}/{match.total} posting skills present on the profile
          ({match.gaps.existing.length} named, {match.gaps.supportedByResume.length} in work history).
        </p>
      ) : null}
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
        {match.reasons.slice(0, 8).map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      {match.gaps.gap.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Not found on profile: {match.gaps.gap.join(", ")}
        </p>
      ) : null}
      {match.caveats.map((c) => (
        <p key={c} className="mt-2 text-xs text-faint">{c}</p>
      ))}
    </div>
  );
}
