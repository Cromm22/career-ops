import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vettd",
  description:
    "Vettd connects job seekers with hiring managers. Seekers find fitting roles; hiring managers get vetted, high-signal leads.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
