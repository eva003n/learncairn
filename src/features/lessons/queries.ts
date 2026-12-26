import "server-only";
import type { Viewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * The lesson title for anyone who can see it, plus the locked content only if
 * RLS returns it. Without a row there is nothing to hide, so nothing can leak.
 */
export async function getLesson(slug: string, lessonId: string, viewer: Viewer | null) {
  if (!UUID.test(lessonId)) return null;
  const supabase = await createClient();
  const { data: lesson, error } = await supabase
    .from("lessons")
    .select("id, title, is_published, modules!inner(is_published, courses!inner(slug))")
    .eq("id", lessonId)
    .eq("modules.courses.slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!lesson) return null;

  const base = { id: lesson.id, title: lesson.title, isVisible: lesson.is_published && lesson.modules.is_published };
  if (!viewer) return { ...base, content: null };

  const [content, resources] = await Promise.all([
    supabase.from("lesson_contents").select("body_markdown, video_url").eq("lesson_id", lessonId).maybeSingle(),
    supabase
      .from("lesson_resources")
      .select("id, file_name, mime_type, size_bytes")
      .eq("lesson_id", lessonId)
      .order("created_at"),
  ]);
  if (content.error) throw content.error;
  if (resources.error) throw resources.error;
  return {
    ...base,
    content: content.data
      ? { body: content.data.body_markdown, videoUrl: content.data.video_url, resources: resources.data }
      : null,
  };
}
