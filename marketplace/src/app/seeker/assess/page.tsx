import { submitAssessmentAction } from "@/app/actions";
import { Button, Card, Badge } from "@/components/ui";
import { pickQuestions, publicQuestion } from "@/lib/assess.mjs";
import { requireUser } from "@/lib/auth-server";
import { findProfile, loadStore } from "@/lib/store.mjs";

export default async function AssessPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; pct?: string; passed?: string }>;
}) {
  const user = await requireUser("seeker");
  const q = await searchParams;
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  const questions = pickQuestions(profile?.skills || [], 5).map(publicQuestion);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-serif text-4xl text-landing">Skills check</h1>
        <p className="mt-3 text-sm text-muted">
          Five questions drawn from skills on your profile (or a general set if none match).
          Pass mark 70%. This is an in-app quiz, not a third-party certification and not a career-ops A–F score.
        </p>
      </div>
      {q.done ? (
        <Card>
          <Badge tone={q.passed === "1" ? "good" : "warn"}>
            {q.passed === "1" ? "Passed" : "Below 70%"}
          </Badge>
          <p className="mt-3 text-lg">You scored {q.pct}%.</p>
          <p className="mt-2 text-sm text-muted">
            The result is stored on this machine and feeds the optional vetting check. You can retake it.
          </p>
        </Card>
      ) : null}
      <Card>
        <form action={submitAssessmentAction} className="space-y-8">
          <input type="hidden" name="questionIds" value={questions.map((item) => item.id).join(",")} />
          {questions.map((item, index) => (
            <fieldset key={item.id} className="space-y-2">
              <legend className="font-medium">
                {index + 1}. {item.prompt}
              </legend>
              <p className="text-xs text-faint">Tagged: {item.skills.join(", ")}</p>
              {item.choices.map((choice: string, choiceIndex: number) => (
                <label key={choice} className="flex items-start gap-2 text-sm">
                  <input type="radio" name={`q-${item.id}`} value={choiceIndex} required className="mt-1" />
                  <span>{choice}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <Button type="submit">Submit answers</Button>
        </form>
      </Card>
    </div>
  );
}
