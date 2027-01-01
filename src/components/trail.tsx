import type { ReactNode } from "react";
import { Tick } from "./icons";

/** Numbered steps joined by a vertical line. The line stops at the last number. */
export function Trail({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <ol className={className}>{children}</ol>;
}

export function TrailStep({
  number, small = false, line = "", done = false, children,
}: { number: number; small?: boolean; line?: string; done?: boolean; children: ReactNode }) {
  return (
    <li className="group relative">
      <span
        aria-hidden="true"
        className={`absolute top-0 -bottom-2 w-0.5 bg-primary group-last:hidden ${small ? "left-[15px]" : "left-[19px]"} ${line}`}
      />
      <span
        aria-hidden="true"
        className={`absolute top-0 left-0 flex items-center justify-center rounded-full border-2 border-primary font-bold ${small ? "size-8" : "size-10 text-lg"} ${
          done ? "bg-primary text-primary-foreground" : small ? "bg-background text-primary" : "bg-card text-primary"
        }`}
      >
        {done ? <Tick className={small ? "size-4" : "size-5"} /> : number}
      </span>
      {children}
    </li>
  );
}
