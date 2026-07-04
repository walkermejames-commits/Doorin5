import type { Metadata } from "next";
import type React from "react";
import { AppNav } from "../components/AppNav";
import { DemoBanner } from "../components/ui/DemoBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Doorin5 | Tunbridge Wells Delivery",
  description: "Single-driver local delivery MVP for Tunbridge Wells",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[var(--duck-background-primary)] text-[var(--duck-cream)] antialiased">
        <DemoBanner />
        <AppNav />
        {children}
      </body>
    </html>
  );
}
