"use client";

import { Button } from "@/components/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <h1 className="text-h1">Something went wrong</h1>
      <p className="mt-6 mb-6 text-lesson">This page didn&apos;t load. Try again in a moment.</p>
      <Button variant="primary" onClick={() => reset()}>Try again</Button>
    </>
  );
}
