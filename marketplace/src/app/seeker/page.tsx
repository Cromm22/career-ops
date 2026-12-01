import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-server";
import { onboardingComplete } from "@/lib/onboarding.mjs";
import { findProfile, loadStore } from "@/lib/store.mjs";

export default async function SeekerHome() {
  const user = await requireUser();
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  if (!onboardingComplete(profile)) {
    const step = Math.max(1, Number(profile?.onboardingStep) || 1);
    redirect(`/seeker/onboard?step=${step}`);
  }
  redirect("/seeker/results");
}
