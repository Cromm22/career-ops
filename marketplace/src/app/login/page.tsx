import Link from "next/link";
import { loginAction } from "@/app/actions";
import { Button, Card, ExampleBadge, Field } from "@/components/ui";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/auth-server";
import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const user = await currentUser();
  if (user) redirect(user.role === "hiring" ? "/hire" : "/seeker");
  const params = await searchParams;
  return (
    <div className="min-h-screen dot-bg">
      <SiteHeader user={null} />
      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-16 lg:grid-cols-2 lg:items-center">
        <div>
          <h1 className="font-serif text-4xl text-landing">Sign in</h1>
          <p className="mt-3 text-muted">
            Local accounts only. Demo logins are labeled example data and live in a JSON file on this machine.
          </p>
        </div>
        <Card>
          {params.error ? (
            <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-800">
              Email or password did not match.
            </p>
          ) : null}
          <form action={loginAction} className="space-y-4">
            <input type="hidden" name="next" value={params.next || ""} />
            <Field label="Email" name="email" type="email" required autoComplete="username" placeholder="you@example.com" />
            <Field label="Password" name="password" type="password" required autoComplete="current-password" />
            <Button type="submit" className="w-full">Sign in</Button>
          </form>
          <p className="mt-4 text-sm text-muted">
            No account? <Link href="/signup" className="text-brand-text underline">Create one</Link>
          </p>
          <div className="mt-6 rounded-lg border border-border bg-background p-3 text-xs text-muted">
            <ExampleBadge />
            <p className="mt-2">jordan@example.com / example-seeker · hiring@example.com / example-hiring</p>
          </div>
        </Card>
      </main>
    </div>
  );
}
