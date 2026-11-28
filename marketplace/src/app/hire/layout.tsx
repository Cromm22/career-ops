import { PageShell } from "@/components/site-header";
import { requireUser } from "@/lib/auth-server";

export default async function HireLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("hiring");
  return <PageShell user={user}>{children}</PageShell>;
}
