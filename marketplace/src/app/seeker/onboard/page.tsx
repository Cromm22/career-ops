import Link from "next/link";
import { redirect } from "next/navigation";
import {
  saveAvoidAction,
  saveCompAction,
  saveLevelsAction,
  saveLinkedInAction,
  saveLocationsAction,
  savePrioritizeAction,
  saveResumeAction,
  saveSizesAction,
} from "@/app/actions";
import { Button, Card } from "@/components/ui";
import { requireUser } from "@/lib/auth-server";
import {
  COMPANY_SIZES,
  LEVELS,
  STEP_COUNT,
  STEP_TITLES,
  WORK_MODES,
} from "@/lib/onboarding.mjs";
import { findProfile, loadStore } from "@/lib/store.mjs";

function CheckList({
  name,
  options,
  selected,
}: {
  name: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  selected: string[];
}) {
  const set = new Set(selected);
  return (
    <ul className="space-y-2">
      {options.map((opt) => (
        <li key={opt.id}>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={opt.id} defaultChecked={set.has(opt.id)} />
            {opt.label}
          </label>
        </li>
      ))}
    </ul>
  );
}

export default async function OnboardPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; error?: string }>;
}) {
  const user = await requireUser();
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  const params = await searchParams;
  let step = Number(params.step) || 1;
  if (!Number.isFinite(step) || step < 1 || step > STEP_COUNT) step = 1;
  if (!String(profile?.cvText || "").trim() && step > 1) {
    redirect("/seeker/onboard?step=1");
  }

  const error = params.error;
  const title = STEP_TITLES[step - 1];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <p className="text-sm text-muted">Step {step} of {STEP_COUNT}</p>
      <h1 className="font-serif text-4xl text-landing">{title}</h1>
      <Card>
        {error ? (
          <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-800">{error}</p>
        ) : null}

        {step === 1 ? (
          <form action={saveResumeAction} className="space-y-4">
            <p className="text-sm text-muted">
              PDF, DOCX, or TXT. We extract the text on the server and store it as your CV.
              Nothing is submitted to an employer.
            </p>
            {profile?.cvFileName ? (
              <p className="text-sm text-muted">Currently using: {profile.cvFileName}</p>
            ) : null}
            <input
              name="resume"
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,text/plain"
              required={!profile?.cvText}
              className="block w-full text-sm"
            />
            <Button type="submit">{profile?.cvText ? "Keep or replace and continue" : "Continue"}</Button>
          </form>
        ) : null}

        {step === 2 ? (
          <form action={saveLinkedInAction} className="space-y-4">
            <p className="text-sm text-muted">Optional. Format check only — we do not log into LinkedIn.</p>
            <input
              name="linkedin"
              type="url"
              defaultValue={profile?.linkedin || ""}
              placeholder="https://linkedin.com/in/you"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <Button type="submit">Continue</Button>
          </form>
        ) : null}

        {step === 3 ? (
          <form action={saveLocationsAction} className="space-y-4">
            <p className="text-sm text-muted">Cities, countries, or regions, one per line. Then how you want to work.</p>
            <textarea
              name="locations"
              rows={4}
              defaultValue={(profile?.workLocations || []).join("\n")}
              placeholder={"Austin, TX\nRemote (US)"}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <CheckList name="workMode" options={WORK_MODES} selected={profile?.workModes || []} />
            <Button type="submit">Continue</Button>
          </form>
        ) : null}

        {step === 4 ? (
          <form action={saveCompAction} className="space-y-4">
            <p className="text-sm text-muted">Total compensation floor in USD. Leave blank if you do not want to use this filter.</p>
            <input
              name="compFloorUsd"
              type="number"
              min={0}
              step={1000}
              defaultValue={profile?.compFloorUsd ?? ""}
              placeholder="180000"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <Button type="submit">Continue</Button>
          </form>
        ) : null}

        {step === 5 ? (
          <form action={saveLevelsAction} className="space-y-4">
            <p className="text-sm text-muted">Select every level you want scored.</p>
            <CheckList name="level" options={LEVELS} selected={profile?.levels || []} />
            <Button type="submit">Continue</Button>
          </form>
        ) : null}

        {step === 6 ? (
          <form action={savePrioritizeAction} className="space-y-4">
            <p className="text-sm text-muted">Companies or industries to boost, comma or newline separated.</p>
            <textarea
              name="prioritize"
              rows={4}
              defaultValue={(profile?.prioritize || []).join("\n")}
              placeholder={"applied AI\nNorthwind Labs"}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <Button type="submit">Continue</Button>
          </form>
        ) : null}

        {step === 7 ? (
          <form action={saveAvoidAction} className="space-y-4">
            <p className="text-sm text-muted">Companies or industries to drop or rank lower.</p>
            <textarea
              name="avoid"
              rows={4}
              defaultValue={(profile?.avoid || []).join("\n")}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <Button type="submit">Continue</Button>
          </form>
        ) : null}

        {step === 8 ? (
          <form action={saveSizesAction} className="space-y-4">
            <p className="text-sm text-muted">Select every size you prefer. Roles without a listed size stay in the list.</p>
            <CheckList name="companySize" options={COMPANY_SIZES} selected={profile?.companySizes || []} />
            <Button type="submit">See matching roles</Button>
          </form>
        ) : null}
      </Card>
      {step > 1 ? (
        <p className="text-sm">
          <Link href={`/seeker/onboard?step=${step - 1}`} className="text-brand-text underline">Back</Link>
        </p>
      ) : null}
    </div>
  );
}
