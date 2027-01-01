import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/queries";
import { getOwnQuestion } from "@/features/quizzes/queries";
import { QuestionForm } from "@/features/quizzes/question-form";

export const metadata: Metadata = { title: "Edit question" };

export default async function EditQuestionPage({ params }: PageProps<"/studio/questions/[id]">) {
  const { id } = await params;
  const viewer = await requireRole("instructor", `/studio/questions/${id}`);
  const question = await getOwnQuestion(viewer, id);
  if (!question) notFound();
  const { prompt, options, explanation } = question;
  return (
    <div className="mx-auto max-w-192">
      <p><Link href={`/studio/quizzes/${question.quiz_id}`} className="link inline-flex min-h-11 items-center">Back to Module {question.quizzes.modules.position} quiz</Link></p>
      <h1 className="my-6 text-h1">Edit question</h1>
      <QuestionForm key={question.id} quizId={question.quiz_id} questionId={question.id} initial={{ prompt, options, explanation, correct: question.correct_option - 1 }} />
    </div>
  );
}
