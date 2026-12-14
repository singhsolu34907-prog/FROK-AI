import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "FORK AI — One thought. Multiple possibilities.",
  description:
    "Select anything you write. Explore three different ways to say it. Choose the one that feels right. FORK AI is a Chrome extension that rewrites selected text without leaving your workflow.",
  keywords: ["AI writing assistant", "Chrome extension", "text rewrite", "tone", "productivity"],
};

export const viewport: Viewport = {
  themeColor: "#101114",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ink font-sans text-fog antialiased">{children}</body>
    </html>
  );
}
