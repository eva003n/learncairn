import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Alert, Check, Close } from "@/components/icons";
import type { CourseProgress } from "@/features/progress/progress";
import { Stones } from "@/features/progress/stones";
import type { QuizAttempt } from "@/lib/supabase/database.types";
import { plural } from "@/lib/text";
import { QuestionText } from "./question-text";

export function QuizResult({
  attempt, progress, moduleNumber, attemptsLeft, courseHref, quizHref, children,
}: {
  attempt: QuizAttempt;
  progress: CourseProgress;
  /** Undefined if the quiz was unpublished after this attempt. */
  moduleNumber?: number;
  /** Null when attempts are unlimited. */
  attemptsLeft: number | null;
  courseHref: string;
  quizHref: string;
  children: ReactNode;
}) {
  const passed = attempt.passed === true;
  const courseModule = progress.modules.find((item) => item.number === moduleNumber);
  const quizAt = progress.steps.findIndex((step) => step.href === quizHref);
  const following = quizAt >= 0 ? progress.steps[quizAt + 1] : undefined;
  const review = courseModule?.steps.find((step) => step.kind === "lesson");
  const canRetry = courseModule !== undefined && attemptsLeft !== 0;

  return (
    <>
      <h1 className="text-h1">{passed ? "You passed" : "Not passed yet"}</h1>
      {attempt.late_answer ? (
        <p className="flex gap-2 rounded-control border border-primary bg-card px-4 py-3 text-primary">
          <Alert className="mt-0.5 size-5" />
          <span><strong>Your last answer arrived after the deadline, so it isn&apos;t counted.</strong> We graded the answers you saved before the time ran out.</span>
        </p>
      ) : null}
      <div className="card flex flex-wrap items-center gap-x-8 gap-y-4">
        <div>
          <p className="font-heading text-5xl leading-none font-bold">{attempt.score}%</p>
          <p className="mt-1 text-small text-muted">
            {attempt.correct_count} of {attempt.question_count} right. You {passed ? "needed" : "need"} {attempt.pass_mark}%.
          </p>
        </div>
        {passed ? (
          <div className="flex items-center gap-5">
            <Stones done={progress.finishedModules} total={progress.moduleCount} />
            <div>
              {courseModule ? <p className="font-bold">{courseModule.finished ? `Module ${moduleNumber} is finished.` : `Finish the lessons in module ${moduleNumber} to add its stone.`}</p> : null}
              <p className="text-small text-muted">{progress.finishedModules} of {plural(progress.moduleCount, "module")}, and {progress.percent}% of the course, complete</p>
            </div>
          </div>
        ) : canRetry ? (
          <p className="min-w-0 flex-1 basis-60">
            {attemptsLeft === null ? "You can try as often as you like." : <>You have <strong>{plural(attemptsLeft, "attempt")} left</strong>.</>} Each attempt picks questions at random again.
          </p>
        ) : courseModule ? (
          <p className="min-w-0 flex-1 basis-60">You&apos;ve used all your attempts. You can carry on with the course, but module {moduleNumber} won&apos;t count as finished. Your instructor can allow more attempts.</p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-3 *:max-sm:w-full">
        {!passed && canRetry ? <ButtonLink href={quizHref} variant="primary">Try again</ButtonLink>
          : following ? <ButtonLink href={following.href} variant="primary">Next: {following.title}</ButtonLink> : null}
        {!passed && review
          ? <ButtonLink href={review.href}>Go back over module {moduleNumber}</ButtonLink>
          : <ButtonLink href={courseHref} variant={following || (!passed && canRetry) ? "secondary" : "primary"}>Back to course</ButtonLink>}
      </div>

      <section aria-labelledby="answers">
        <h2 id="answers" className="mb-3 text-h2">Your answers</h2>
        <div className="card">
          <ol className="-my-4">
            {attempt.questions.map((question, index) => (
              <li key={question.position} className="flex gap-3 border-t border-border py-4 first:border-t-0">
                {question.is_right ? <Check className="mt-0.5 size-5 text-success" /> : <Close className="mt-0.5 size-5 text-destructive" />}
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-bold">{index + 1}. <QuestionText>{question.prompt}</QuestionText></p>
                  <p>
                    <strong className={question.is_right ? "text-success" : "text-destructive"}>{question.is_right ? "Right." : "Wrong."}</strong>{" "}
                    {question.choice === null ? "You didn't answer." : <>You chose: <QuestionText>{question.options[question.choice - 1]}</QuestionText></>}
                  </p>
                  {question.correct_option && !question.is_right ? (
                    <p>Correct answer: <QuestionText>{question.options[question.correct_option - 1]}</QuestionText></p>
                  ) : null}
                  {question.explanation ? <p className="text-small text-muted"><QuestionText>{question.explanation}</QuestionText></p> : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      {passed ? null : <p className="text-small text-muted">Correct answers and explanations appear once you pass.</p>}
      {children}
    </>
  );
}
