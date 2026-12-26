"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { TextArea, TextField } from "@/components/field";
import { Markdown } from "@/components/markdown";
import { Notice } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import { saveLesson } from "./actions";

const TABS = ["Write", "Preview"] as const;
type Values = { title: string; videoUrl: string; body: string };

/** Asks before a link, a reload or a closed tab throws away unsaved work. */
function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href]");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || link.getAttribute("href")?.startsWith("#")) return;
      if (window.confirm("You have unsaved changes. Leave without saving?")) {
        window.removeEventListener("beforeunload", onUnload);
      } else {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
}

export function LessonForm({
  lessonId, heading, isPublished, moduleIsPublished, initial,
}: { lessonId: string; heading: string; isPublished: boolean; moduleIsPublished: boolean; initial: Values }) {
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Write");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const { state, pending, notice, formProps } = useFormAction(saveLesson);

  // A finished save makes what was sent the new baseline. Later typing still counts as unsaved.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.status === "success") setSaved(submitted);
  }

  const dirty = (Object.keys(values) as (keyof Values)[]).some((key) => values[key] !== saved[key]);
  useLeaveWarning(dirty);

  const field = (key: keyof Values) => ({
    value: values[key],
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [key]: event.target.value }),
  });

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + TABS.length) % TABS.length;
    setTab(TABS[target]);
    tabs.current[target]?.focus();
  };

  return (
    <form
      {...formProps}
      onSubmit={(event) => {
        if (!pending) setSubmitted(values);
        formProps.onSubmit(event);
      }}
    >
      <input type="hidden" name="lessonId" value={lessonId} />
      <Notice notice={notice} className="mt-6" />
      <div className="my-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-h1">{heading}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-small text-muted">
            <Badge status={isPublished ? "Published" : "Draft"} />
            {isPublished && !moduleIsPublished ? <span>Hidden because its module is a draft.</span> : null}
            {dirty ? <span>You have unsaved changes.</span> : null}
          </p>
        </div>
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Saving…" className="shrink-0 self-start sm:self-center">
          Save lesson
        </Button>
      </div>

      <section className="card flex flex-col gap-5" aria-labelledby="content">
        <h2 id="content" className="text-h2">Content</h2>
        <TextField label="Title" name="title" required {...field("title")} error={state.fieldErrors?.title} />
        <TextField label="Video link" name="videoUrl" type="url" {...field("videoUrl")} hint="YouTube or Vimeo. Choose a video with captions." error={state.fieldErrors?.videoUrl} />
        <div>
          <div role="tablist" aria-label="Lesson text" className="flex border-b border-border">
            {TABS.map((name, index) => (
              <button
                key={name}
                ref={(node) => { tabs.current[index] = node; }}
                type="button"
                role="tab"
                id={`tab-${name}`}
                aria-selected={tab === name}
                aria-controls={`panel-${name}`}
                tabIndex={tab === name ? 0 : -1}
                onClick={() => setTab(name)}
                onKeyDown={(event) => onTabKey(event, index)}
                className={`-mb-px min-h-11 border-b-3 px-4 font-bold text-primary ${tab === name ? "border-primary" : "border-transparent hover:border-border"}`}
              >
                {name}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="panel-Write" aria-labelledby="tab-Write" hidden={tab !== "Write"} className="mt-4">
            <TextArea
              label="Lesson text (Markdown)" name="body" rows={16} className="font-mono text-[0.9375rem]"
              {...field("body")} hint="Start with # and don't skip levels." error={state.fieldErrors?.body}
            />
          </div>
          <div role="tabpanel" id="panel-Preview" aria-labelledby="tab-Preview" hidden={tab !== "Preview"} tabIndex={0} className="mt-6">
            {tab === "Preview" ? (
              values.body.trim() ? <Markdown>{values.body}</Markdown> : <p className="text-muted">Nothing to preview yet.</p>
            ) : null}
          </div>
        </div>
      </section>
    </form>
  );
}
