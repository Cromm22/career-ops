import Link from "next/link";
import { signupAction } from "@/app/actions";
import { Button, Card, Field } from "@/components/ui";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/auth-server";
import { redirect } from "next/navigation";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; role?: string }>;
}) {
  const user = await currentUser();
  if (user) redirect(user.role === "hiring" ? "/hire" : "/seeker");
  const params = await searchParams;
  const role = params.role === "hiring" ? "hiring" : "seeker";
  return (
    <div className="min-h-screen dot-bg">
      <SiteHeader user={null} />
      <main className="mx-auto max-w-lg px-4 py-16">
        <h1 className="font-serif text-4xl text-landing">Create an account</h1>
        <p className="mt-3 text-sm text-muted">
          This is a local MVP. Passwords are scrypt-hashed in <code>marketplace/.data/</code>.
          Do not use a password you use anywhere else.
        </p>
        <Card className="mt-8">
          {params.error ? (
            <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-800">{params.error}</p>
          ) : null}
          <form action={signupAction} className="space-y-4">
            <fieldset className="space-y-2 text-sm">
              <legend className="mb-1 font-medium">I am</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="role" value="seeker" defaultChecked={role === "seeker"} />
                Looking for a job
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="role" value="hiring" defaultChecked={role === "hiring"} />
                Hiring
              </label>
            </fieldset>
            <Field label="Full name" name="fullName" required autoComplete="name" />
            <Field label="Email" name="email" type="email" required autoComplete="email" />
            <Field label="Password (min 8 characters)" name="password" type="password" required autoComplete="new-password" />
            <Button type="submit" className="w-full">Create account</Button>
          </form>
          <p className="mt-4 text-sm text-muted">
            Already have one? <Link href="/login" className="text-brand-text underline">Sign in</Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
