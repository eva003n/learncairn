import "server-only";
import { getViewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import { TutorError } from "./groq";

/**
 * The lesson an AI request may use, after counting the request against the
 * learner's limit. Null when this person can't study the lesson.
 */
export async function claimLesson(lessonId: string) {
  if (!(await getViewer())) return null;
  const supabase = await createClient();
  const { data: claim, error } = await supabase.rpc("claim_tutor_request", { p_lesson_id: lessonId });
  if (error) throw error;
  if (claim === "denied") return null;
  if (claim === "limit") throw new TutorError("limit");
  const lesson = await supabase
    .from("lessons").select("title, lesson_contents(body_markdown)").eq("id", lessonId).maybeSingle();
  if (lesson.error) throw lesson.error;
  const body = lesson.data?.lesson_contents?.body_markdown.trim();
  return lesson.data && body ? { supabase, title: lesson.data.title, body } : null;
}

export async function getTutorHistory(lessonId: string, limit: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tutor_messages")
    .select("role, content, source")
    .eq("lesson_id", lessonId)
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data.reverse();
}
