"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Alert, Check } from "@/components/icons";
import { failure, SAVE_FAILED } from "@/lib/form-state";
import { saveNote } from "@/features/progress/actions";

const PAUSE_MS = 800;
type Status = "idle" | "saving" | "saved" | "failed";

/** Saves after each pause in typing, and when the learner leaves the lesson. */
export function NotesPanel({ lessonId, lessonTitle, initial }: { lessonId: string; lessonTitle: string; initial: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const text = useRef(initial);
  const saved = useRef(initial);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // One save at a time, so an older note can't land after a newer one.
  async function save() {
    clearTimeout(timer.current);
    if (busy.current || text.current === saved.current) return;
    busy.current = true;
    setStatus("saving");
    let ok = true;
    while (ok && text.current !== saved.current) {
      const body = text.current;
      const result = await saveNote({ lessonId, body }).catch(() => failure(SAVE_FAILED));
      ok = result.status === "success";
      if (ok) saved.current = body;
    }
    busy.current = false;
    setStatus(ok ? "saved" : "failed");
  }

  const latestSave = useRef(save);
  useEffect(() => { latestSave.current = save; });
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (text.current !== saved.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void latestSave.current();
    };
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-5">
      <label htmlFor="note">Your notes on <strong>{lessonTitle}</strong></label>
      <textarea
        id="note"
        defaultValue={initial}
        maxLength={5000}
        aria-describedby="note-hint"
        className="control min-h-50 flex-1 resize-none"
        onChange={(event) => {
          text.current = event.target.value;
          setStatus("saving");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => void save(), PAUSE_MS);
        }}
        onBlur={() => void save()}
      />
      <div role="status">
        {status === "failed" ? (
          <div className="flex gap-2 rounded-control border border-destructive px-4 py-3 text-destructive">
            <Alert className="mt-0.5 size-5" />
            <div>
              <p>Your note isn&apos;t saved. Keep this page open and try again.</p>
              <Button className="mt-3" onClick={() => void save()}>Try again</Button>
            </div>
          </div>
        ) : status === "idle" ? null : (
          <p className="flex items-center gap-2">
            {status === "saved" ? <><Check className="size-5 text-success" /> Saved</> : "Saving…"}
          </p>
        )}
      </div>
      <p id="note-hint" className="text-small text-muted">Only you can see your notes. Up to 5,000 characters.</p>
    </div>
  );
}
