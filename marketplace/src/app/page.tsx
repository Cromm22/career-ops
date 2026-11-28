import Link from "next/link";
import { Badge, Card, ExampleBadge, buttonVariants } from "@/components/ui";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/auth-server";
import { cn } from "@/lib/cn";

export default async function LandingPage() {
  const user = await currentUser();
  return (
    <div className="min-h-screen dot-bg">
      <SiteHeader user={user} />
      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14">
          <p className="text-sm font-medium text-brand-text">Experimental MVP · local-only · built on career-ops</p>
          <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-[1.1] text-landing sm:text-6xl">
            High-signal hiring.<br />Honest matching.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted">
            Job seekers get a guided path to roles that actually fit. Hiring managers
            see candidates who passed an explicit, inspectable bar — not a pile of
            unverified CVs. Nothing is fabricated. Example records are labeled.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup?role=seeker" className={cn(buttonVariants(), "rounded-full px-5 py-2.5")}>
              I&apos;m looking for a job
            </Link>
            <Link href="/signup?role=hiring" className={cn(buttonVariants({ variant: "outline" }), "rounded-full px-5 py-2.5")}>
              I&apos;m hiring
            </Link>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 lg:grid-cols-2">
          <Card id="seekers" className="bg-gradient-to-br from-brand/10 via-transparent to-transparent">
            <Badge tone="brand">Job seekers</Badge>
            <h2 className="mt-3 font-serif text-3xl text-landing">Find roles worth the night</h2>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li>Build a profile from the same shape career-ops uses in <code className="text-foreground">cv.md</code>.</li>
              <li>Browse openings and see a skill-overlap score from <code className="text-foreground">jd-skill-gap.mjs</code> — not a guessed “AI match %”.</li>
              <li>Express interest only once you are vetted. Quality over volume; the CLI never auto-submits, and neither do we.</li>
            </ul>
            <Link href="/signup?role=seeker" className={cn(buttonVariants(), "mt-6")}>Create a seeker account</Link>
          </Card>
          <Card id="hiring" className="bg-gradient-to-bl from-brand/10 via-transparent to-transparent">
            <Badge tone="info">Hiring managers</Badge>
            <h2 className="mt-3 font-serif text-3xl text-landing">Leads you can defend</h2>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li>Post a role with requirements a classifier can actually read.</li>
              <li>See only <strong className="font-medium text-foreground">vetted</strong> candidates, with the checks that passed and why they fit this posting.</li>
              <li>Vetting is a checklist, not theater: completeness, self-attested work history, optional LinkedIn URL format, optional skills quiz.</li>
            </ul>
            <Link href="/signup?role=hiring" className={cn(buttonVariants(), "mt-6")}>Create a hiring account</Link>
          </Card>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16">
          <h2 className="font-serif text-3xl text-landing">What “vetted” means here</h2>
          <p className="mt-3 max-w-3xl text-muted">
            career-ops was built so candidates could choose companies, not so anyone
            could launder guesses into facts. The marketplace inherits that rule.
            A vetted badge means the checks below passed. It does <em>not</em> mean we
            called an employer or logged into LinkedIn.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Profile complete", "Name, headline, location, summary, skills, at least one role — typed by the candidate."],
              ["Work history self-attested", "Employer, title, dates, a responsibility. We do not verify employment."],
              ["LinkedIn URL (optional)", "Format check on linkedin.com/in/… only. Not identity proof."],
              ["Skills quiz (optional)", "Short in-app questions on listed skills. Pass mark 70%. Not a certification."],
            ].map(([title, body]) => (
              <Card key={title} className="p-4">
                <h3 className="font-medium">{title}</h3>
                <p className="mt-2 text-sm text-muted">{body}</p>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-sm text-faint">
            Required: the first two. Vetted = both required checks plus at least one optional, so 3 of 4.
            Fit scores reuse career-ops skill extraction; they are not the A–F evaluation in <code>modes/oferta.md</code>.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl text-landing">Try it with example accounts</h2>
              <ExampleBadge />
            </div>
            <p className="mt-2 max-w-3xl text-sm text-muted">
              These people and companies are fictional. Use them to walk the flows.
              Do not reuse a password you use anywhere else — this MVP stores scrypt
              hashes in a local JSON file and is not production auth.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-background p-4 text-sm">
                <p className="font-medium">Job seeker (vetted)</p>
                <p className="mt-1 text-muted">jordan@example.com</p>
                <p className="font-mono text-xs text-faint">password: example-seeker</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-4 text-sm">
                <p className="font-medium">Hiring manager</p>
                <p className="mt-1 text-muted">hiring@example.com</p>
                <p className="font-mono text-xs text-faint">password: example-hiring</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-faint">
              Riley Okonkwo (riley@example.com / example-seeker) is an incomplete example profile on purpose — they should not appear in hiring leads.
            </p>
          </Card>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-faint">
        Built on the open-source career-ops agent. Local MVP. Never auto-submits an application.
      </footer>
    </div>
  );
}
