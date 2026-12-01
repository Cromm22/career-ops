import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth-server";
import { findProfile, loadStore } from "@/lib/store.mjs";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login?next=/seeker/tailor", request.url));
  }
  const roleId = new URL(request.url).searchParams.get("roleId") || "";
  const store = await loadStore();
  const profile = findProfile(store, user.id);
  const draft = profile?.tailored?.[roleId];
  if (!draft?.markdown) {
    return new NextResponse("No draft for that role.", { status: 404 });
  }
  const slug = String(draft.company || roleId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "role";
  return new NextResponse(draft.markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="vettd-resume-${slug}.md"`,
    },
  });
}
