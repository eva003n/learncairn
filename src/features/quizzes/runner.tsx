"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Alert, Check, Clock } from "@/components/icons";
import { Notice } from "@/components/notice";
import { FocusBar, FocusMain } from "@/features/classroom/focus-bar";
import { failure } from "@/lib/form-state";
import type { QuizAttempt } from "@/lib/supabase/database.types";
import { plural } from "@/lib/text";
import { saveAnswer, submitQuiz } from "./actions";
import { QuestionText } from "./question-text";
import { formatClock } from "./schemas";

const RETRY_MS = 3000;
const focusLater = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

/**
 * Taking a quiz. The clock here is only a display: the server decides when time
 * is up and grades only what it has saved.
 */
export function QuizRunner({ attempt, title, courseHref }: { attempt: QuizAttempt; title: string; courseHref: string }) {
  const router = useRouter();
  const { questions } = attempt;
  const [view, setView] = useState<"question" | "review" | "over">("question");
  const [index, setIndex] = useState(() => Math.max(0, questions.findIndex((question) => question.choice === null)));
  const [answers, setAnswers] = useState(() => questions.map((question) => question.choice));
  const [left, setLeft] = useState(Math.ceil(attempt.seconds_left ?? 0));
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "waiting">("idle");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  /** Answers the server hasn't confirmed, by question position. */
  const unsaved = useRef(new Map<number, number>());
  /** Positions with an answer on the server. */
  const confirmed = useRef(new Set(questions.filter((question) => question.choice !== null).map((question) => question.position)));
  const sending = useRef<Promise<boolean> | null>(null);
  const retry = useRef<ReturnType<typeof setTimeout>>(undefined);
  const over = useRef(false);

  function finish(message: string) {
    if (over.current) return;
    over.current = true;
    clearTimeout(retry.current);
    setSavedCount(confirmed.current.size);
    setView("over");
    setAnnouncement(message);
    focusLater("quiz-over");
  }

  /** Sends waiting answers one at a time. True when nothing is left to save. */
  function flush(): Promise<boolean> {
    clearTimeout(retry.current);
    sending.current ??= (async () => {
      for (const [position, choice] of unsaved.current) {
        const result = await saveAnswer({ attemptId: attempt.id, position, choice }).catch(() => "failed" as const);
        if (result === "late" || result === "closed") {
          finish(result === "late" ? "Time's up. Your saved answers were submitted." : "This attempt is already submitted.");
          return false;
        }
        if (result === "failed") {
          setSaving("waiting");
          return false;
        }
        confirmed.current.add(position);
        // Changed again while it was being sent? Then the newer choice still has to go.
        if (unsaved.current.get(position) === choice) unsaved.current.delete(position);
      }
      return true;
    })().finally(() => { sending.current = null; });
    return sending.current.then((saved) => {
      if (saved && unsaved.current.size > 0) return flush();
      if (saved) setSaving("saved");
      else if (!over.current) retry.current = setTimeout(() => void flush(), RETRY_MS);
      return saved;
    });
  }

  const onTick = useEffectEvent((seconds: number) => {
    if (over.current) return;
    setLeft((before) => {
      if (before > 300 && seconds <= 300) setAnnouncement("5 minutes left");
      else if (before > 60 && seconds <= 60) setAnnouncement("1 minute left");
      return seconds;
    });
    if (seconds > 0) return;
    finish("Time's up. Your saved answers were submitted.");
    // Not essential: the server grades an expired attempt the next time it is read.
    void submitQuiz(attempt.id).catch(() => undefined);
  });
  useEffect(() => {
    // Date.now, because performance.now can stop while a laptop sleeps.
    const deadline = Date.now() + (attempt.seconds_left ?? 0) * 1000;
    const timer = setInterval(() => onTick(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
    // Only the first value counts. Later renders must not move the deadline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt.id]);

  const onOnline = useEffectEvent(() => {
    if (unsaved.current.size > 0) void flush();
  });
  useEffect(() => {
    const online = () => onOnline();
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current.size > 0 && !over.current) event.preventDefault();
    };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", warn);
      clearTimeout(retry.current);
    };
  }, []);

  function choose(choice: number) {
    setAnswers(answers.map((answer, at) => (at === index ? choice : answer)));
    unsaved.current.set(questions[index].position, choice);
    if (saving !== "waiting") setSaving("saving");
    void flush();
  }

  function show(next: number) {
    setView("question");
    setIndex(next);
    if (saving === "saved") setSaving("idle");
    focusLater("question-heading");
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    if (unsaved.current.size > 0 && !(await flush())) {
      if (!over.current) setError("Your last answer isn't saved yet, so the quiz wasn't submitted. Check your connection and try again.");
      setSubmitting(false);
      return;
    }
    const result = await submitQuiz(attempt.id).catch(() => failure("The quiz wasn't submitted. Check your connection and try again."));
    if (result.status === "error") {
      setError(result.message ?? null);
      setSubmitting(false);
      return;
    }
    over.current = true;
    router.refresh(); // The page now shows the result instead.
  }

  const total = questions.length;
  const question = questions[index];
  const answered = answers.filter((answer) => answer !== null).length;
  const low = left <= 60;
  const last = index === total - 1;
  const missing = total - answered;

  return (
    <>
      <FocusBar href={courseHref} title={title}>
        {view === "over" ? null : (
          <p
            role="timer"
            className={`flex min-h-11 items-center gap-2 rounded-full border px-4 font-bold tabular-nums ${low ? "border-2 border-destructive text-destructive" : "border-input"}`}
          >
            <Clock /> {formatClock(left)} left
          </p>
        )}
      </FocusBar>
      <p role="status" className="sr-only">{announcement}</p>
      <FocusMain>
        {view === "over" ? (
          <>
            <h1 id="quiz-over" tabIndex={-1} className="text-h1 outline-none">{left <= 0 ? "Time's up" : "This attempt is over"}</h1>
            <p className="text-lesson">
              {left <= 0
                ? `We submitted the ${plural(savedCount, "answer")} you saved before the time ran out. Questions without an answer count as wrong.`
                : "It was submitted, perhaps in another tab."}
            </p>
            <Button variant="primary" className="self-start max-sm:w-full" onClick={() => router.refresh()}>See your result</Button>
          </>
        ) : view === "review" ? (
          <>
            <div>
              <h1 id="quiz-review" tabIndex={-1} className="text-h1 outline-none">Check your answers</h1>
              <p className="mt-2">
                {missing === 0
                  ? `All ${total} questions have an answer.`
                  : `${plural(missing, "question")} ${missing === 1 ? "has" : "have"} no answer and will count as wrong.`}
              </p>
            </div>
            <div className="card">
              <ol className="-my-3">
                {questions.map((item, at) => {
                  const choice = answers[at];
                  return (
                    <li key={item.position} className="flex flex-col items-start gap-2 border-t border-border py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <div className="min-w-0">
                        <p className="font-bold">{at + 1}. <QuestionText>{item.prompt}</QuestionText></p>
                        {choice === null
                          ? <p className="text-destructive">No answer</p>
                          : <p><QuestionText>{item.options[choice - 1]}</QuestionText></p>}
                      </div>
                      <Button className="shrink-0" aria-label={`${choice === null ? "Answer" : "Change answer to"} question ${at + 1}`} onClick={() => show(at)}>
                        {choice === null ? "Answer" : "Change"}
                      </Button>
                    </li>
                  );
                })}
              </ol>
            </div>
            <Notice notice={error ? { kind: "error", text: error } : null} />
            <Button variant="primary" className="self-start max-sm:w-full" pending={submitting} pendingLabel="Submitting…" onClick={() => void submit()}>Submit quiz</Button>
            <p className="text-small text-muted">You can&apos;t change your answers after you submit.</p>
          </>
        ) : (
          <>
            <div>
              <h1 id="question-heading" tabIndex={-1} className="text-h3 outline-none">Question {index + 1} of {total}</h1>
              <p className="text-small text-muted">{answered} of {total} answered</p>
            </div>
            {low ? (
              <p className="flex gap-2 rounded-control border border-destructive bg-card px-4 py-3 text-destructive">
                <Alert className="mt-0.5 size-5" />
                <span><strong>Less than a minute left.</strong> Your saved answers will be submitted when time runs out.</span>
              </p>
            ) : null}
            <Notice notice={saving === "waiting" ? { kind: "error", text: "Your last answer isn't saved yet. Check your connection: we'll keep trying. The clock is still running." } : null} />
            <fieldset className="card min-w-0">
              <legend className="float-left mb-5 w-full font-heading text-[1.375rem] leading-[1.875rem] font-semibold"><QuestionText>{question.prompt}</QuestionText></legend>
              <div className="clear-both flex flex-col gap-3">
                {question.options.map((option, at) => {
                  const chosen = answers[index] === at + 1;
                  return (
                    <label
                      key={`${question.position}-${at}`}
                      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
                        chosen ? "border-primary bg-background" : "border-border bg-card hover:border-primary"
                      }`}
                    >
                      <input
                        type="radio" name={`question-${question.position}`} checked={chosen} onChange={() => choose(at + 1)}
                        className="size-5 shrink-0 accent-primary focus-visible:outline-none"
                      />
                      <span className="min-w-0"><QuestionText>{option}</QuestionText></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <p role="status" className="flex min-h-6 items-center gap-2">
              {saving === "saved" ? <><Check className="size-5 text-success" /> Answer saved</>
                : saving === "waiting" ? <><Alert className="size-5 text-destructive" /> Not saved yet</>
                : null}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button aria-disabled={index === 0} onClick={() => show(index - 1)}>Previous</Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (!last) return show(index + 1);
                  setView("review");
                  focusLater("quiz-review");
                }}
              >
                {last ? "Check your answers" : "Next question"}
              </Button>
            </div>
            <nav aria-label="Questions" className="border-t border-border pt-5">
              <ol className="flex flex-wrap gap-2">
                {questions.map((item, at) => {
                  const done = answers[at] !== null;
                  return (
                    <li key={item.position}>
                      <button
                        type="button"
                        aria-label={`Question ${at + 1}, ${done ? "answered" : "no answer"}`}
                        aria-current={at === index ? "step" : undefined}
                        onClick={() => show(at)}
                        className={`size-11 rounded-control border-2 font-bold ${at === index ? "border-foreground" : done ? "border-primary" : "border-input"} ${done ? "bg-primary text-primary-foreground" : "bg-card"}`}
                      >
                        {at + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-2 text-small text-muted">Filled numbers have an answer.</p>
            </nav>
          </>
        )}
      </FocusMain>
    </>
  );
}
