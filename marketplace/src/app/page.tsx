import Link from "next/link";
import { Badge, Card, ExampleBadge, buttonVariants } from "@/components/ui";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";

const HERO =
  "Vettd gives job seekers a guided path to real roles that actually fit. Upload your resume, tell us what you want, and see every role scored against your actual experience, not a guessed match.";

export default async function LandingPage() {
  const user = await currentUser();
  return (
    <div className="min-h-screen dot-bg">
      <SiteHeader user={user} />
      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14">
          <p className="max-w-3xl font-serif text-3xl leading-snug text-landing sm:text-4xl">
            {HERO}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className={cn(buttonVariants(), "rounded-full px-5 py-2.5")}>
              I&apos;m looking for a job
            </Link>
            <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "rounded-full px-5 py-2.5")}>
              Sign in
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16">
          <Card id="seekers" className="bg-gradient-to-br from-brand/10 via-transparent to-transparent">
            <Badge tone="brand">How it works</Badge>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-muted">
              <li>Upload a resume (PDF, DOCX, or TXT). We extract the text and keep it as your CV.</li>
              <li>Answer a few questions, one at a time: LinkedIn, location, pay floor, level, companies to prioritize or avoid, company size.</li>
              <li>See every role scored against the text of your CV — skill-overlap from a classifier, not a guessed “AI match %”.</li>
              <li>Pick the best-fit roles and download a tailored draft that only reorders and emphasizes what you already wrote.</li>
            </ul>
            <Link href="/signup" className={cn(buttonVariants(), "mt-6")}>Create an account</Link>
          </Card>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl text-landing">Try it with an example account</h2>
              <ExampleBadge />
            </div>
            <p className="mt-2 max-w-3xl text-sm text-muted">
              This person and the listed roles are fictional. Use them to walk the flow.
              Do not reuse a password you use anywhere else — this MVP stores scrypt
              hashes in a local JSON file and is not production auth.
            </p>
            <div className="mt-5 max-w-md rounded-xl border border-border bg-background p-4 text-sm">
              <p className="font-medium">Job seeker</p>
              <p className="mt-1 text-muted">jordan@example.com</p>
              <p className="font-mono text-xs text-faint">password: example-seeker</p>
            </div>
          </Card>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-faint">
        Vettd never auto-submits an application.
      </footer>
    </div>
  );
}
