import "server-only";
import { toCard } from "@/features/catalog/queries";
import type { Viewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

export async function isEnrolled(viewer: Viewer | null, courseId: string) {
  if (viewer?.role !== "learner") return false;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("learner_id", viewer.id)
    .eq("course_id", courseId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** Enrolled and currently published courses, newest enrollment first. */
export async function getMyCourses(viewer: Viewer) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select(`
      enrolled_at,
      courses!inner(
        id, slug, title, summary, level, enrollment_count,
        categories(name),
        instructors(profiles(display_name)),
        modules(id, title, lessons(id, title), quizzes(id))
      )
    `)
    .eq("learner_id", viewer.id)
    .eq("courses.is_published", true)
    .eq("courses.modules.is_published", true)
    .eq("courses.modules.lessons.is_published", true)
    .eq("courses.modules.quizzes.is_published", true)
    .order("position", { referencedTable: "courses.modules" })
    .order("position", { referencedTable: "courses.modules.lessons" })
    .order("enrolled_at", { ascending: false });
  if (error) throw error;
  return data.map((row) => ({ ...toCard(row.courses), modules: row.courses.modules }));
}
