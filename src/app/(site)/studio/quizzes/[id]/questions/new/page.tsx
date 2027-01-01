import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/queries";
import { getOwnQuiz } from "@/features/quizzes/queries";
import { QuestionForm } from "@/features/quizzes/question-form";

export const metadata: Metadata = { title: "New question" };

export default async function NewQuestionPage({ params }: PageProps<"/studio/quizzes/[id]/questions/new">) {
  const { id } = await params;
  const viewer = await requireRole("instructor", `/studio/quizzes/${id}/questions/new`);
  const quiz = await getOwnQuiz(viewer, id);
  if (!quiz) notFound();
  return (
    <div className="mx-auto max-w-192">
      <p><Link href={`/studio/quizzes/${quiz.id}`} className="link inline-flex min-h-11 items-center">Back to Module {quiz.modules.position} quiz</Link></p>
      <h1 className="my-6 text-h1">New question</h1>
      <QuestionForm quizId={quiz.id} />
    </div>
  );
}
