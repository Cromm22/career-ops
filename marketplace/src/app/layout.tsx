import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vettd",
  description:
    "Vettd connects job seekers with hiring managers. Seekers get a guided path to real roles that actually fit. Hiring managers see candidates who passed an explicit, inspectable bar, not a pile of unverified CVs. Nothing is fabricated.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
