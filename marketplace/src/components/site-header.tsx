import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { buttonVariants } from "@/components/ui";
import { cn } from "@/lib/cn";

type User = { id: string; email: string; role: "seeker"; example?: boolean } | null;

export function SiteHeader({ user }: { user: User }) {
  const home = user ? "/seeker" : "/";
  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href={home} className="flex items-center gap-2 font-medium">
          <span className="inline-flex size-7 items-center justify-center rounded-md bg-brand text-xs font-bold text-brand-foreground">
            V
          </span>
          <span>Vettd</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {!user ? (
            <>
              <Link href="/#seekers" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                How it works
              </Link>
              <Link href="/login" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Sign in
              </Link>
              <Link href="/signup" className={cn(buttonVariants({ variant: "primary", size: "sm" }))}>
                Create account
              </Link>
            </>
          ) : (
            <>
              <Link href="/seeker/results" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>Matches</Link>
              <Link href="/seeker/tailor" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>Tailor</Link>
              <Link href="/seeker/onboard?step=1" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>Preferences</Link>
              <SignOut />
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function SignOut() {
  return (
    <form action={logoutAction}>
      <button type="submit" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
        Sign out
      </button>
    </form>
  );
}

export function PageShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: User;
}) {
  return (
    <div className="min-h-screen dot-bg">
      <SiteHeader user={user} />
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
