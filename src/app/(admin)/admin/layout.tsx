import type { Metadata } from "next";
import "../../globals.css";
import { fontVariables } from "@/fonts";

export const metadata: Metadata = {
  title: { default: "Roush admin", template: "%s · Roush admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
