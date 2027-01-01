"use client";

import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import { startQuiz } from "./actions";

/** Also continues an attempt that is still open. */
export function StartButton({ quizId, slug, label }: { quizId: string; slug: string; label: string }) {
  const { pending, notice, formProps } = useFormAction(startQuiz);
  return (
    <form {...formProps}>
      <input type="hidden" name="quizId" value={quizId} />
      <input type="hidden" name="slug" value={slug} />
      <Button type="submit" variant="primary" pending={pending} pendingLabel="Opening…" className="max-sm:w-full">{label}</Button>
      <Notice notice={notice} className="mt-3" />
    </form>
  );
}
