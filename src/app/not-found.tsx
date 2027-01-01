import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell>
      <h1 className="text-h1">Page not found</h1>
      <p className="mt-6 mb-6 text-lesson">We can&apos;t find that page. It may have been unpublished.</p>
      <ButtonLink href="/courses" variant="primary">Browse courses</ButtonLink>
    </SiteShell>
  );
}
