import "server-only";
import type { Viewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";
import type { Records } from "./progress";

/** The learner's completed lessons and passed quizzes in these courses. Null for anyone else. */
export async function getRecords(viewer: Viewer | null, courseIds: string[]): Promise<Records | null> {
  if (viewer?.role !== "learner") return null;
  const supabase = await createClient();
  // A quiz that ran out while the learner was away is graded here first.
  const closed = await supabase.rpc("close_expired_attempts");
  if (closed.error) throw closed.error;
  const [lessons, quizzes] = await Promise.all([
    supabase
      .from("lesson_progress")
      .select("lesson_id, lessons!inner(modules!inner(course_id))")
      .in("lessons.modules.course_id", courseIds),
    supabase.from("quiz_attempts").select("quiz_id, score").eq("passed", true),
  ]);
  if (lessons.error) throw lessons.error;
  if (quizzes.error) throw quizzes.error;
  return {
    lessons: new Set(lessons.data.map((row) => row.lesson_id)),
    quizzes: new Map(quizzes.data.map((row) => [row.quiz_id, row.score ?? 0])),
  };
}

export async function getBookmarks() {
  const supabase = await createClient();
  // RLS returns only the learner's own rows, and only lessons that are still published.
  const { data, error } = await supabase
    .from("lesson_bookmarks")
    .select("lesson_id, lessons!inner(title, modules!inner(courses!inner(slug, title)))")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((row) => ({
    lessonId: row.lesson_id,
    title: row.lessons.title,
    course: row.lessons.modules.courses.title,
    href: `/courses/${row.lessons.modules.courses.slug}/lessons/${row.lesson_id}`,
  }));
}
