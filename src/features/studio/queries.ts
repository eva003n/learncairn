import "server-only";
import type { Viewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Published courses are readable by everyone, so every studio query also checks the owner.

export async function getOwnCourses(viewer: Viewer) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, is_published, enrollment_count")
    .eq("instructor_id", viewer.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getOwnCourse(viewer: Viewer, id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select(`
      id, slug, title, summary, description, category_slug, level, is_published, enrollment_count,
      modules(id, title, is_published, lessons(id, title, is_published), quizzes(id, is_published, quiz_questions(id)))
    `)
    .eq("id", id)
    .eq("instructor_id", viewer.id)
    .order("position", { referencedTable: "modules" })
    .order("position", { referencedTable: "modules.lessons" })
    .maybeSingle();
  if (error) throw error;
  return data;
}
export type OwnCourse = NonNullable<Awaited<ReturnType<typeof getOwnCourse>>>;
export type OwnModule = OwnCourse["modules"][number];

export async function getOwnLesson(viewer: Viewer, id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lessons")
    .select(`
      id, title, is_published,
      modules!inner(is_published, courses!inner(id, title)),
      lesson_contents(body_markdown, video_url),
      lesson_resources(id, file_name, mime_type, size_bytes)
    `)
    .eq("id", id)
    .eq("modules.courses.instructor_id", viewer.id)
    .order("created_at", { referencedTable: "lesson_resources" })
    .maybeSingle();
  if (error) throw error;
  return data;
}
export type OwnLesson = NonNullable<Awaited<ReturnType<typeof getOwnLesson>>>;

export async function getOwnProfile(viewer: Viewer) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("instructors")
    .select("headline, bio")
    .eq("id", viewer.id)
    .single();
  if (error) throw error;
  return data;
}
