import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/queries";
import { getCourse } from "@/features/catalog/queries";
import { FocusBar, FocusMain } from "@/features/classroom/focus-bar";
import { courseProgress, NO_RECORDS } from "@/features/progress/progress";
import { getRecords } from "@/features/progress/queries";
import { AttemptTable } from "@/features/quizzes/attempt-table";
import { getAttempt, getAttempts, getQuiz } from "@/features/quizzes/queries";
import { QuizResult } from "@/features/quizzes/result";
import { QuizRunner } from "@/features/quizzes/runner";

export const metadata: Metadata = { title: "Quiz attempt" };

export default async function AttemptPage({ params }: PageProps<"/courses/[slug]/quizzes/[quizId]/attempts/[attemptId]">) {
  const { slug, quizId, attemptId } = await params;
  const path = `/courses/${slug}`;
  const quizHref = `${path}/quizzes/${quizId}`;
  const viewer = await requireRole("learner", `${quizHref}/attempts/${attemptId}`);
  const [course, attempt] = await Promise.all([getCourse(slug), getAttempt(attemptId)]);
  if (!course || !attempt || attempt.quiz_id !== quizId) notFound();

  const moduleNumber = course.modules.findIndex((module) => module.quizzes?.id === quizId) + 1 || undefined;
  const title = moduleNumber ? `Module ${moduleNumber} quiz` : "Module quiz";
  if (attempt.submitted_at === null) {
    return <QuizRunner key={attempt.id} attempt={attempt} title={title} courseHref={path} />;
  }

  const [records, attempts, quiz] = await Promise.all([
    getRecords(viewer, [course.id]), getAttempts(quizId), getQuiz(slug, quizId),
  ]);
  return (
    <>
      <FocusBar href={path} title={title} />
      <FocusMain>
        <QuizResult
          attempt={attempt}
          progress={courseProgress(course, records ?? NO_RECORDS)}
          moduleNumber={moduleNumber}
          attemptsLeft={quiz && quiz.max_attempts !== null ? Math.max(0, quiz.max_attempts - attempts.length) : null}
          courseHref={path}
          quizHref={quizHref}
        >
          <AttemptTable attempts={attempts} />
        </QuizResult>
      </FocusMain>
    </>
  );
}
