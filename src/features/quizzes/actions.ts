"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { getViewer } from "@/features/auth/queries";
import { failure, invalid, NOT_FOUND, SAVE_FAILED, success, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";
import { answerSchema, questionSchema, settingsSchema } from "./schemas";

const refresh = () => revalidatePath("/", "layout");

// Learner actions. The database checks the deadline, the attempt's owner and the limit.

const START_PROBLEMS: Record<string, string> = {
  quiz_not_available: "This quiz isn't available. It may have been unpublished.",
  quiz_already_passed: "You've already passed this quiz.",
  quiz_no_attempts_left: "You've used all your attempts.",
};

export async function startQuiz(_state: FormState, data: FormData): Promise<FormState> {
  const quizId = String(data.get("quizId"));
  const slug = String(data.get("slug"));
  if (!isUuid(quizId) || !/^[a-z0-9-]+$/.test(slug)) return failure(NOT_FOUND);
  const path = `/courses/${slug}/quizzes/${quizId}`;
  if (!(await getViewer())) redirect(`/login?next=${encodeURIComponent(path)}`);
  const supabase = await createClient();
  const { data: attemptId, error } = await supabase.rpc("start_quiz_attempt", { p_quiz_id: quizId });
  if (error) {
    const known = START_PROBLEMS[error.message];
    if (!known) console.error("startQuiz", error);
    return failure(known ?? "The quiz didn't start, so no attempt was used. Try again.");
  }
  redirect(`${path}/attempts/${attemptId}`);
}

/** 'failed' means try again. 'late' and 'closed' mean the attempt is over. */
export async function saveAnswer(input: z.input<typeof answerSchema>): Promise<"saved" | "late" | "closed" | "failed"> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return "failed";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_quiz_answer", {
    p_attempt_id: parsed.data.attemptId, p_position: parsed.data.position, p_choice: parsed.data.choice,
  });
  if (!error) return data;
  console.error("saveAnswer", error);
  return "failed";
}

export async function submitQuiz(attemptId: string): Promise<FormState> {
  const problem = "Your quiz wasn't submitted. Your saved answers are safe. Try again.";
  if (!isUuid(attemptId)) return failure(problem);
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_quiz_attempt", { p_attempt_id: attemptId });
  if (!error) return success();
  console.error("submitQuiz", error);
  return failure(problem);
}

// Instructor actions. RLS limits every write to the owner's quizzes.

async function requireInstructor() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/studio");
  return viewer.role === "instructor" ? createClient() : null;
}

const NOT_ENOUGH = "A published quiz needs at least as many questions in its bank as each attempt uses.";

function saveFailed(action: string, error: { code?: string; message: string }): FormState {
  if (error.message.includes("quiz_needs_questions")) return failure(NOT_ENOUGH);
  if (error.code === "42501") return failure(NOT_FOUND);
  console.error(action, error);
  return failure(SAVE_FAILED);
}

export async function addQuiz(moduleId: string): Promise<FormState> {
  const supabase = await requireInstructor();
  if (!supabase || !isUuid(moduleId)) return failure(NOT_FOUND);
  const { data, error } = await supabase.from("quizzes").insert({ module_id: moduleId }).select("id").single();
  if (error?.code === "23505") return failure("This module already has a quiz. Reload the page to see it.");
  if (error) return saveFailed("addQuiz", error);
  refresh();
  redirect(`/studio/quizzes/${data.id}`);
}

export async function saveSettings(_state: FormState, data: FormData): Promise<FormState> {
  const supabase = await requireInstructor();
  if (!supabase) return failure(NOT_FOUND);
  const parsed = settingsSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error, "Your changes weren't saved. Fix the marked fields.");
  const { quizId, ...settings } = parsed.data;
  const { data: row, error } = await supabase.from("quizzes").update(settings).eq("id", quizId).select("id").maybeSingle();
  if (error?.message.includes("quiz_needs_questions")) {
    return {
      status: "error",
      message: "Your changes weren't saved. Fix the marked fields.",
      fieldErrors: { questions_per_attempt: "The bank doesn't have that many questions. Add more first, or use a smaller number." },
    };
  }
  if (error) return saveFailed("saveSettings", error);
  if (!row) return failure(NOT_FOUND);
  refresh();
  return success("Settings saved.");
}

export async function setQuizPublished(quizId: string, published: boolean): Promise<FormState> {
  const supabase = await requireInstructor();
  if (!supabase || !isUuid(quizId)) return failure(NOT_FOUND);
  const { data, error } = await supabase
    .from("quizzes").update({ is_published: published === true }).eq("id", quizId).select("id").maybeSingle();
  if (error) return saveFailed("setQuizPublished", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  return success(published ? "Quiz published." : "Quiz unpublished. Only you can see it.");
}

export async function saveQuestion(input: z.input<typeof questionSchema>): Promise<FormState> {
  const supabase = await requireInstructor();
  if (!supabase) return failure(NOT_FOUND);
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "This question wasn't saved. Fix the marked fields.");
  const { quizId, questionId, correct, ...question } = parsed.data;
  const row = { ...question, correct_option: correct! + 1 };
  const { data, error } = questionId
    ? await supabase.from("quiz_questions").update(row).eq("id", questionId).eq("quiz_id", quizId).select("id").maybeSingle()
    : await supabase.from("quiz_questions").insert({ ...row, quiz_id: quizId }).select("id").maybeSingle();
  if (error) return saveFailed("saveQuestion", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  redirect(`/studio/quizzes/${quizId}?saved=1`);
}

export async function deleteQuestion(id: string): Promise<FormState> {
  const supabase = await requireInstructor();
  if (!supabase || !isUuid(id)) return failure(NOT_FOUND);
  const { data, error } = await supabase.from("quiz_questions").delete().eq("id", id).select("id").maybeSingle();
  if (error?.message.includes("quiz_needs_questions")) {
    return failure("Each attempt needs this many questions. Add another, lower the number in Settings, or unpublish the quiz first.");
  }
  if (error) return saveFailed("deleteQuestion", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  return success("Question deleted.");
}
