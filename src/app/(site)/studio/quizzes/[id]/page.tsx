import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/queries";
import { getOwnQuiz } from "@/features/quizzes/queries";
import { QuizEditor } from "@/features/quizzes/quiz-editor";

export const metadata: Metadata = { title: "Edit quiz" };

export default async function EditQuizPage({ params, searchParams }: PageProps<"/studio/quizzes/[id]">) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const viewer = await requireRole("instructor", `/studio/quizzes/${id}`);
  const quiz = await getOwnQuiz(viewer, id);
  if (!quiz) notFound();
  const { courses: course, position } = quiz.modules;
  return (
    <div className="mx-auto max-w-240">
      <p><Link href={`/studio/courses/${course.id}`} className="link inline-flex min-h-11 items-center">Back to {course.title}</Link></p>
      <QuizEditor quiz={quiz} title={`Module ${position} quiz`} saved={saved === "1"} />
    </div>
  );
}
