import Link from "next/link";
import type { ReactNode } from "react";
import { Back } from "@/components/icons";

/** The slim bar on quiz pages. */
export function FocusBar({ href, title, children }: { href: string; title: string; children?: ReactNode }) {
  return (
    <header className="grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-4 border-b border-border bg-card px-4 py-2.5 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
      <Link href={href} className="flex min-h-11 items-center gap-1 justify-self-start font-bold text-primary hover:underline">
        <Back /> Back to course
      </Link>
      <p className="font-bold max-sm:hidden">{title}</p>
      <div className="justify-self-end">{children}</div>
    </header>
  );
}

export function FocusMain({ children }: { children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-192 flex-1 flex-col gap-6 px-4 pt-12 pb-16 outline-none sm:px-6">
      {children}
    </main>
  );
}
