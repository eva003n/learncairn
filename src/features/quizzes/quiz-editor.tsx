"use client";

import { useRef, useState, useTransition } from "react";
import { Badge } from "@/components/badge";
import { Button, ButtonLink } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { SelectField, TextField } from "@/components/field";
import { Alert } from "@/components/icons";
import { Notice, type NoticeContent } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import { failure, SAVE_FAILED, type FormState } from "@/lib/form-state";
import { plural } from "@/lib/text";
import { deleteQuestion, saveSettings, setQuizPublished } from "./actions";
import type { OwnQuiz } from "./queries";
import { QuestionText } from "./question-text";
import { ATTEMPT_CHOICES, neededToPass } from "./schemas";

function Settings({ quiz }: { quiz: OwnQuiz }) {
  const { state, pending, notice, formProps } = useFormAction(saveSettings);
  const errors = state.fieldErrors ?? {};
  const per = quiz.questions_per_attempt;
  const attempts = quiz.max_attempts === null ? "unlimited" : String(quiz.max_attempts);
  const choices: string[] = [...ATTEMPT_CHOICES];
  return (
    <section className="card" aria-labelledby="settings">
      <h2 id="settings" className="mb-4 text-h2">Settings</h2>
      <form {...formProps} className="flex flex-col gap-5">
        <Notice notice={notice} />
        <input type="hidden" name="quizId" value={quiz.id} />
        <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <TextField label="Time limit, in minutes" name="time_limit_minutes" inputMode="numeric" defaultValue={quiz.time_limit_minutes} hint="1 to 180." error={errors.time_limit_minutes} />
          <TextField label="Pass mark, in %" name="pass_mark" inputMode="numeric" defaultValue={quiz.pass_mark} hint={`1 to 100. ${quiz.pass_mark}% of ${plural(per, "question")} means ${neededToPass(quiz.pass_mark, per)} right.`} error={errors.pass_mark} />
          <TextField label="Questions in each attempt" name="questions_per_attempt" inputMode="numeric" defaultValue={per} hint="Picked at random from the bank." error={errors.questions_per_attempt} />
          <SelectField label="Attempts allowed" name="max_attempts" defaultValue={attempts} hint="For each learner." error={errors.max_attempts}>
            <option value="unlimited">Unlimited</option>
            {choices.map((value) => <option key={value} value={value}>{value}</option>)}
          </SelectField>
        </div>
        <p className="text-small text-muted">Changes apply to attempts that start after you save. A new attempt limit applies at once.</p>
        <Button type="submit" pending={pending} pendingLabel="Saving…" className="self-end">Save settings</Button>
      </form>
    </section>
  );
}

export function QuizEditor({ quiz, title, saved }: { quiz: OwnQuiz; title: string; saved: boolean }) {
  const [notice, setNotice] = useState<NoticeContent>(saved ? { kind: "success", text: "Question saved." } : null);
  const [pending, start] = useTransition();
  const [deleting, setDeleting] = useState<OwnQuiz["quiz_questions"][number] | null>(null);
  const bank = useRef<HTMLHeadingElement>(null);
  const questions = quiz.quiz_questions;
  const per = quiz.questions_per_attempt;
  const published = quiz.is_published;
  const blocked = !published && questions.length < per;

  const show = (result: FormState) =>
    setNotice({ kind: result.status === "success" ? "success" : "error", text: result.message ?? SAVE_FAILED });

  const confirmDelete = () =>
    start(async () => {
      if (!deleting) return;
      const result = await deleteQuestion(deleting.id).catch(() => failure(SAVE_FAILED));
      setDeleting(null);
      show(result);
      requestAnimationFrame(() => bank.current?.focus());
    });

  return (
    <div className="mt-6 flex flex-col gap-6">
      <Notice notice={notice} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-h1">{title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-small text-muted">
            <Badge status={published ? "Published" : "Draft"} /> {quiz.modules.title}
            {published && !quiz.modules.is_published ? <span>Hidden because its module is a draft.</span> : null}
          </p>
        </div>
        <Button
          className="shrink-0 self-start sm:self-center"
          variant={published || blocked ? "secondary" : "primary"}
          aria-disabled={blocked}
          aria-describedby={blocked ? "publish-blocked" : undefined}
          pending={pending && !deleting}
          pendingLabel={published ? "Unpublishing…" : "Publishing…"}
          onClick={() => start(async () => show(await setQuizPublished(quiz.id, !published).catch(() => failure(SAVE_FAILED))))}
        >
          {published ? "Unpublish" : "Publish"}
        </Button>
      </div>
      {blocked ? (
        <p id="publish-blocked" className="flex gap-2">
          <Alert className="mt-0.5 size-5" />
          You can publish this quiz once its bank has at least {plural(per, "question")}.{questions.length > 0 ? ` It has ${questions.length}.` : ""}
        </p>
      ) : null}

      <Settings quiz={quiz} />

      <section className="card" aria-labelledby="bank">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="bank" ref={bank} tabIndex={-1} className="text-h2">Question bank</h2>
            <p className="mt-1 text-small text-muted">{plural(questions.length, "question")}. Each attempt uses {per}.</p>
          </div>
          <ButtonLink href={`/studio/quizzes/${quiz.id}/questions/new`} variant={published || blocked ? "primary" : "secondary"}>Add question</ButtonLink>
        </div>
        {questions.length === 0 ? (
          <p>This quiz has no questions yet. Add at least {per}, because each attempt uses {per}.</p>
        ) : (
          <ol>
            {questions.map((question) => (
              <li key={question.id} className="flex flex-col items-start gap-2 border-t border-border py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <p className="min-w-0"><QuestionText>{question.prompt}</QuestionText></p>
                <div className="flex shrink-0 gap-2">
                  <ButtonLink href={`/studio/questions/${question.id}`} aria-label={`Edit: ${question.prompt}`}>Edit</ButtonLink>
                  <Button id={`delete-${question.id}`} className="text-destructive!" aria-label={`Delete: ${question.prompt}`} onClick={() => setDeleting(question)}>Delete</Button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {deleting ? (
        <ConfirmDialog
          title="Delete question?"
          body={`"${deleting.prompt}" will leave the question bank. Past attempts keep their scores. You can't undo this.`}
          action="Delete question" pendingLabel="Deleting…" pending={pending}
          onConfirm={confirmDelete}
          onClose={() => {
            const { id } = deleting;
            requestAnimationFrame(() => document.getElementById(`delete-${id}`)?.focus());
            setDeleting(null);
          }}
        />
      ) : null}
    </div>
  );
}
