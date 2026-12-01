import { PageShell } from "@/components/site-header";
import { requireUser } from "@/lib/auth-server";

export default async function SeekerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <PageShell user={user}>{children}</PageShell>;
}
