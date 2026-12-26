import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: { default: "Learncairn: Follow those who've been there", template: "%s | Learncairn" },
  description: "Clear, step-by-step courses, each built by someone who has already walked the path.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${atkinson.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:rounded-control focus:bg-card focus:px-4 focus:py-3 focus:font-bold focus:text-primary">
          Skip to main content
        </a>
        <SiteHeader />
        <div id="phone-menu" />
        <main id="main" tabIndex={-1} className="page flex-1 pt-12 outline-none">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
