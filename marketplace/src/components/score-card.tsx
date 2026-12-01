type Match = {
  score: number;
  covered: number;
  total: number;
  reasons: string[];
  caveats: string[];
  gaps: { existing: string[]; supportedByResume: string[]; gap: string[] };
  methodology: string;
};

export function ScoreCard({
  match,
  extraReasons,
}: {
  match: Match;
  extraReasons?: string[];
}) {
  const reasons = extraReasons && extraReasons.length > 0 ? extraReasons : match.reasons;
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-serif text-3xl text-landing">{match.score.toFixed(1)}</span>
        <span className="text-sm text-muted">/ 5 skill-overlap</span>
      </div>
      <p className="mt-1 text-xs text-faint">{match.methodology}</p>
      {match.total > 0 ? (
        <p className="mt-2 text-sm text-muted">
          {match.covered}/{match.total} posting skills found in your CV
          ({match.gaps.existing.length} named, {match.gaps.supportedByResume.length} in work history).
        </p>
      ) : null}
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
        {reasons.slice(0, 8).map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      {match.gaps.gap.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Not found in your CV: {match.gaps.gap.join(", ")}
        </p>
      ) : null}
      {match.caveats.map((c) => (
        <p key={c} className="mt-2 text-xs text-faint">{c}</p>
      ))}
    </div>
  );
}
