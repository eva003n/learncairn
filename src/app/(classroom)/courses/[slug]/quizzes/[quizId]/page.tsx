import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Badge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { Notice } from "@/components/notice";
import { getViewer } from "@/features/auth/queries";
import { getCourse } from "@/features/catalog/queries";
import { FocusBar, FocusMain } from "@/features/classroom/focus-bar";
import { Locked } from "@/features/enrollment/locked";
import { isEnrolled } from "@/features/enrollment/queries";
import { courseProgress } from "@/features/progress/progress";
import { AttemptTable } from "@/features/quizzes/attempt-table";
import { getAttempts, getQuiz } from "@/features/quizzes/queries";
import { neededToPass } from "@/features/quizzes/schemas";
import { StartButton } from "@/features/quizzes/start-button";
import { plural } from "@/lib/text";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage({ params }: PageProps<"/courses/[slug]/quizzes/[quizId]">) {
  const { slug, quizId } = await params;
  const [course, viewer, quiz] = await Promise.all([getCourse(slug), getViewer(), getQuiz(slug, quizId)]);
  if (!course || !quiz) notFound();

  const path = `/courses/${course.slug}`;
  const isOwner = viewer?.id === course.instructorId;
  const enrolled = await isEnrolled(viewer, course.id);
  const attempts = enrolled ? await getAttempts(quiz.id) : [];
  const { modules, steps } = courseProgress(course);
  const moduleNumber = modules.find((module) => module.id === quiz.module_id)?.number;
  const title = moduleNumber ? `Module ${moduleNumber} quiz` : "Module quiz";
  const following = steps[steps.findIndex((step) => step.id === quiz.id) + 1];

  const open = attempts.find((attempt) => attempt.submitted_at === null);
  const passed = attempts.find((attempt) => attempt.passed);
  const left = quiz.max_attempts === null ? null : Math.max(0, quiz.max_attempts - attempts.length);
  const spent = !open && !passed && left === 0;

  let notice: string | null = null;
  let action: ReactNode;
  if (isOwner) {
    notice = "This is a preview. Learners start the quiz here, and no progress is recorded for you.";
    action = <ButtonLink href={`/studio/quizzes/${quiz.id}`} variant="primary" className="self-start">Edit quiz</ButtonLink>;
  } else if (open) {
    notice = "You have an attempt in progress. The clock is still running.";
    action = <StartButton quizId={quiz.id} slug={course.slug} label="Continue quiz" />;
  } else if (passed) {
    notice = `You passed this quiz with ${passed.score}%.`;
    action = <ButtonLink href={`${path}/quizzes/${quiz.id}/attempts/${passed.id}`} variant="primary" className="self-start max-sm:w-full">See your result</ButtonLink>;
  } else if (spent) {
    notice = `You've used all ${plural(quiz.max_attempts ?? 0, "attempt")}. You can carry on with the course, but this module won't count as finished. Your instructor can allow more attempts.`;
    action = following
      ? <ButtonLink href={following.href} variant="primary" className="self-start max-sm:w-full">Next: {following.title}</ButtonLink>
      : <ButtonLink href={path} variant="primary" className="self-start max-sm:w-full">Back to course</ButtonLink>;
  } else {
    action = (
      <div>
        <StartButton quizId={quiz.id} slug={course.slug} label="Start quiz" />
        {left === null ? null : <p className="mt-2 text-small text-muted">You have {plural(left, "attempt")} left.</p>}
      </div>
    );
  }

  const facts = [
    ["Questions", String(quiz.questions_per_attempt)],
    ["Time limit", plural(quiz.time_limit_minutes, "minute")],
    ["To pass", `${quiz.pass_mark}% (${neededToPass(quiz.pass_mark, quiz.questions_per_attempt)} of ${quiz.questions_per_attempt})`],
    ["Attempts", quiz.max_attempts === null ? "Unlimited" : `${quiz.max_attempts} allowed`],
  ];

  return (
    <>
      <FocusBar href={path} title={title} />
      <FocusMain>
        <div>
          <p className="text-small text-muted">{quiz.modules.title}</p>
          <h1 className="mt-1 text-h1">{title}</h1>
          {quiz.is_published ? null : (
            <p className="mt-3 flex flex-wrap items-center gap-3 text-small text-muted"><Badge status="Draft" /> Only you can see this draft.</p>
          )}
        </div>
        {!enrolled && !isOwner ? (
          <Locked what="quiz" viewer={viewer} courseId={course.id} coursePath={path} returnTo={`${path}/quizzes/${quiz.id}`} />
        ) : (
          <>
            {notice ? <Notice notice={{ kind: "info", text: notice }} /> : null}
            <div className="card flex flex-col gap-5">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {facts.map(([label, value]) => (
                  <div key={label}><dt className="text-small text-muted">{label}</dt><dd className="text-h3">{value}</dd></div>
                ))}
              </dl>
              {passed || spent ? null : (
                <ul className="flex list-disc flex-col gap-2 border-t border-border pt-5 pl-5">
                  <li>{open ? "The clock keeps running if you close the page." : "The clock starts when you select the button below. It keeps running if you close the page."}</li>
                  <li>Each answer is saved when you choose it. When time runs out, your saved answers are submitted for you.</li>
                  <li>Questions are picked at random, so each attempt is different.</li>
                  <li>The tutor and your notes are closed during the quiz.</li>
                </ul>
              )}
              {action}
            </div>
            <AttemptTable attempts={attempts} />
          </>
        )}
      </FocusMain>
    </>
  );
}
