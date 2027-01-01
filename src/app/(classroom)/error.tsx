"use client";

import { Button, ButtonLink } from "@/components/button";

export default function ClassroomError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" tabIndex={-1} className="page flex-1 pt-12 outline-none">
      <h1 className="text-h1">Something went wrong</h1>
      <p className="mt-6 mb-6 text-lesson">This page didn&apos;t load. Anything already saved is safe. Try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={() => reset()}>Try again</Button>
        <ButtonLink href="/my-learning">My Learning</ButtonLink>
      </div>
    </main>
  );
}
