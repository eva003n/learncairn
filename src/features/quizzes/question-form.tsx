"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/button";
import { FieldError, TextArea } from "@/components/field";
import { Notice } from "@/components/notice";
import { failure, idle, SAVE_FAILED } from "@/lib/form-state";
import { saveQuestion } from "./actions";

type Values = { prompt: string; options: string[]; correct: number | null; explanation: string };
const EMPTY: Values = { prompt: "", options: ["", "", "", ""], correct: null, explanation: "" };

export function QuestionForm({ quizId, questionId = null, initial = EMPTY }: { quizId: string; questionId?: string | null; initial?: Values }) {
  // Each option keeps its own key, so removing one doesn't move text between fields.
  const [options, setOptions] = useState(() => initial.options.map((text, key) => ({ key, text })));
  const [correct, setCorrect] = useState<number | null>(initial.correct);
  const [state, setState] = useState(idle);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const nextKey = useRef(initial.options.length);
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.fieldErrors) form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")?.focus();
  }, [state]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const index = options.findIndex((option) => option.key === correct);
    start(async () => {
      const result = await saveQuestion({
        quizId, questionId,
        prompt: String(data.get("prompt")),
        options: options.map((option) => option.text),
        correct: index < 0 ? null : index,
        explanation: String(data.get("explanation")),
      }).catch((error: unknown) => {
        // A successful save ends in a redirect, which Next.js delivers as an error to pass on.
        if (error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_REDIRECT")) throw error;
        return failure(SAVE_FAILED);
      });
      if (result) setState(result);
    });
  };

  return (
    <form ref={form} onSubmit={submit} noValidate className="card flex flex-col gap-6">
      <Notice notice={state.status === "error" && !pending ? { kind: "error", text: state.message ?? SAVE_FAILED } : null} />
      <TextArea label="Question" name="prompt" rows={3} defaultValue={initial.prompt} hint="Up to 500 characters. Put code between `backticks`." error={errors.prompt} />
      <fieldset className="min-w-0" aria-describedby={`options-hint${errors.correct ? " correct-error" : ""}`}>
        <legend className="font-bold">Answer options</legend>
        <p id="options-hint" className="mb-3 text-small text-muted">Add 2 to 6, and mark the one correct answer.</p>
        {errors.correct ? <FieldError id="correct-error">{errors.correct}</FieldError> : null}
        <div className="mt-2 flex flex-col gap-3">
          {options.map(({ key, text }, index) => {
            const name = `Option ${index + 1}`;
            return (
              <div key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <input
                  type="text" aria-label={name} value={text} maxLength={300}
                  aria-invalid={(errors.options && text.trim() === "") || undefined}
                  aria-describedby={errors.options ? "options-error" : undefined}
                  onChange={(event) => setOptions(options.map((option) => (option.key === key ? { key, text: event.target.value } : option)))}
                  className="control min-w-0 flex-1 basis-full sm:basis-0"
                />
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input
                    type="radio" name="correct" checked={correct === key} onChange={() => setCorrect(key)}
                    data-invalid={errors.correct ? true : undefined} className="size-5 accent-primary"
                  />
                  Correct<span className="sr-only">: {name}</span>
                </label>
                <Button
                  aria-label={`Remove ${name.toLowerCase()}`} aria-disabled={options.length <= 2}
                  onClick={() => {
                    setOptions(options.filter((option) => option.key !== key));
                    if (correct === key) setCorrect(null);
                    requestAnimationFrame(() => document.getElementById("add-option")?.focus());
                  }}
                >
                  Remove
                </Button>
              </div>
            );
          })}
        </div>
        {errors.options ? <div className="mt-2"><FieldError id="options-error">{errors.options}</FieldError></div> : null}
        <Button id="add-option" className="mt-4" aria-disabled={options.length >= 6} onClick={() => setOptions([...options, { key: nextKey.current++, text: "" }])}>
          Add option
        </Button>
      </fieldset>
      <TextArea label="Explanation (optional)" name="explanation" rows={3} defaultValue={initial.explanation} hint="Learners see this only after they pass. Up to 1,000 characters." error={errors.explanation} />
      <div className="flex flex-wrap justify-end gap-3">
        <ButtonLink href={`/studio/quizzes/${quizId}`}>Cancel</ButtonLink>
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Saving…">Save question</Button>
      </div>
    </form>
  );
}
