import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** The header and footer around every page except the classroom. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div id="phone-menu" />
      <main id="main" tabIndex={-1} className="page flex-1 pt-12 outline-none">{children}</main>
      <SiteFooter />
    </>
  );
}
