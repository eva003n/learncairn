import "server-only";
import type { Viewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

const SETTINGS = "id, module_id, time_limit_minutes, pass_mark, questions_per_attempt, max_attempts, is_published" as const;

export async function getQuiz(slug: string, quizId: string) {
  if (!isUuid(quizId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quizzes")
    .select(`${SETTINGS}, modules!inner(title, courses!inner(slug))`)
    .eq("id", quizId)
    .eq("modules.courses.slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** The learner's own attempts, oldest first. Ones that ran out are graded before they are read. */
export async function getAttempts(quizId: string) {
  const supabase = await createClient();
  const closed = await supabase.rpc("close_expired_attempts");
  if (closed.error) throw closed.error;
  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("id, started_at, expires_at, submitted_at, score, passed")
    .eq("quiz_id", quizId)
    .order("started_at");
  if (error) throw error;
  return data;
}
export type AttemptSummary = Awaited<ReturnType<typeof getAttempts>>[number];

/** Questions come without answers until the attempt is submitted: see get_quiz_attempt. */
export async function getAttempt(attemptId: string) {
  if (!isUuid(attemptId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_quiz_attempt", { p_attempt_id: attemptId });
  if (error) throw error;
  return data;
}

// Studio. Published quizzes are readable by everyone, so these also check the owner.

export async function getOwnQuiz(viewer: Viewer, id: string) {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quizzes")
    .select(`${SETTINGS},
      modules!inner(title, position, is_published, courses!inner(id, title)),
      quiz_questions(id, prompt)`)
    .eq("id", id)
    .eq("modules.courses.instructor_id", viewer.id)
    .order("created_at", { referencedTable: "quiz_questions" })
    .order("id", { referencedTable: "quiz_questions" })
    .maybeSingle();
  if (error) throw error;
  return data;
}
export type OwnQuiz = NonNullable<Awaited<ReturnType<typeof getOwnQuiz>>>;

export async function getOwnQuestion(viewer: Viewer, id: string) {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quiz_questions")
    .select("id, quiz_id, prompt, options, correct_option, explanation, quizzes!inner(modules!inner(position, courses!inner(id)))")
    .eq("id", id)
    .eq("quizzes.modules.courses.instructor_id", viewer.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
