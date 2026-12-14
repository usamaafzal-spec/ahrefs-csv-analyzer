import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ahrefs CSV Analyzer — Starter",
  description: "Upload Ahrefs CSV keywords and discover SEO opportunities.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
