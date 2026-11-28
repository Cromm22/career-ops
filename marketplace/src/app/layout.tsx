import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "career-ops marketplace",
  description:
    "A two-sided career marketplace MVP: job seekers find fitting roles; hiring managers get vetted, high-signal leads. Built on career-ops matching.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
