"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/button";
import { Bookmark, Check } from "@/components/icons";
import { Notice } from "@/components/notice";
import { failure, SAVE_FAILED } from "@/lib/form-state";
import { setBookmark, setComplete } from "@/features/progress/actions";

type Neighbour = { title: string; href: string } | undefined;

/** The bar under a lesson. The filled button is "Mark as complete", then "Next". */
export function LessonFooter({
  lessonId, done, tracked, previous, next, courseHref,
}: { lessonId: string; done: boolean; tracked: boolean; previous: Neighbour; next: Neighbour; courseHref: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const focusNext = useRef<string | null>(null);

  // The pressed button disappears after the save, so focus moves to the one that replaces it.
  useEffect(() => {
    if (focusNext.current) document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  }, [done]);

  const change = (on: boolean) =>
    start(async () => {
      const result = await setComplete({ lessonId, on }).catch(() => failure(SAVE_FAILED));
      setError(result.status === "error" ? result.message ?? SAVE_FAILED : null);
      if (result.status === "success") focusNext.current = on ? "next-step" : "mark-complete";
    });

  const forward = next
    ? <ButtonLink id="next-step" href={next.href} variant="primary" className="max-sm:w-full">Next: {next.title}</ButtonLink>
    : <ButtonLink id="next-step" href={courseHref} variant="primary" className="max-sm:w-full">Back to course</ButtonLink>;

  return (
    <section aria-label="Lesson steps" className="border-t border-border bg-card px-4 py-3 sm:px-8">
      <Notice notice={error ? { kind: "error", text: error } : null} className="mb-3" />
      <div className="flex flex-wrap items-center gap-3">
        {previous ? <ButtonLink href={previous.href} aria-label={`Previous: ${previous.title}`}>Previous</ButtonLink> : null}
        <p role="status" className="mr-auto flex items-center gap-2 text-success">
          {tracked && done ? <><Check /> Lesson complete</> : null}
        </p>
        {!tracked ? forward : done ? (
          <>
            <Button pending={pending} pendingLabel="Saving…" aria-label="Undo: mark this lesson as not complete" onClick={() => change(false)}>Undo</Button>
            {forward}
          </>
        ) : (
          <Button id="mark-complete" variant="primary" pending={pending} pendingLabel="Saving…" onClick={() => change(true)}>Mark as complete</Button>
        )}
      </div>
    </section>
  );
}

export function BookmarkButton({ lessonId, saved }: { lessonId: string; saved: boolean }) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <div className="shrink-0">
      <Button
        aria-pressed={saved}
        aria-disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await setBookmark({ lessonId, on: !saved }).catch(() => failure(SAVE_FAILED));
            setFailed(result.status === "error");
          })}
      >
        <Bookmark filled={saved} /> Bookmark
      </Button>
      <p role="status" className="text-small text-destructive">{failed ? "Not saved. Try again." : null}</p>
    </div>
  );
}
