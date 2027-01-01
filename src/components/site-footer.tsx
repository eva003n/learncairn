import Link from "next/link";
import { Mark } from "./icons";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="page flex flex-col gap-4 py-8 text-small sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-muted">
          <Mark mono className="size-6" />
          Learncairn. Follow those who&apos;ve been there.
        </p>
        <Link href="/courses" className="link inline-flex min-h-11 items-center self-start sm:self-center">Courses</Link>
      </div>
    </footer>
  );
}
