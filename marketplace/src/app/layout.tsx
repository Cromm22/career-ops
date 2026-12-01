import type { Metadata } from "next";
import "./globals.css";

const HERO =
  "Vettd gives job seekers a guided path to real roles that actually fit. Upload your resume, tell us what you want, and see every role scored against your actual experience, not a guessed match.";

export const metadata: Metadata = {
  title: "Vettd",
  description: HERO,
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
