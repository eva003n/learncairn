import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { CatalogFilters } from "./schemas";

const CARD_COLUMNS = `
  id, slug, title, summary, level, enrollment_count,
  categories(name),
  instructors(profiles(display_name)),
  modules(id, lessons(id))
` as const;

type CardRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  level: string;
  enrollment_count: number;
  categories: { name: string } | null;
  instructors: { profiles: { display_name: string } | null } | null;
  modules: { lessons: unknown[] }[];
};

export const toCard = (row: CardRow) => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  level: row.level,
  category: row.categories?.name ?? "",
  instructor: row.instructors?.profiles?.display_name ?? "",
  moduleCount: row.modules.length,
  lessonCount: row.modules.reduce((sum, module) => sum + module.lessons.length, 0),
  enrollmentCount: row.enrollment_count,
});
export type CourseCardData = ReturnType<typeof toCard>;

export async function getCategories() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("slug, name").order("name");
  if (error) throw error;
  return data;
}

/**
 * Published courses, newest first. RLS also lets instructors read their own
 * drafts, so every level is filtered here to show them what everyone else sees.
 */
export async function getCourses(filters: Partial<CatalogFilters> = {}, limit?: number) {
  const supabase = await createClient();
  let query = supabase
    .from("courses")
    .select(CARD_COLUMNS)
    .eq("is_published", true)
    .eq("modules.is_published", true)
    .eq("modules.lessons.is_published", true)
    .order("created_at", { ascending: false });
  if (filters.q) query = query.textSearch("search", filters.q, { type: "websearch", config: "english" });
  if (filters.category) query = query.eq("category_slug", filters.category);
  if (filters.level) query = query.eq("level", filters.level);
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  return data.map(toCard);
}

/** A course and its published syllabus. Null when RLS hides the course or it doesn't exist. */
export const getCourse = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select(`
      id, slug, title, summary, description, level, is_published, enrollment_count, instructor_id,
      categories(name),
      instructors(headline, bio, profiles(display_name)),
      modules(id, title, lessons(id, title), quizzes(id))
    `)
    .eq("slug", slug)
    .eq("modules.is_published", true)
    .eq("modules.lessons.is_published", true)
    .eq("modules.quizzes.is_published", true)
    .order("position", { referencedTable: "modules" })
    .order("position", { referencedTable: "modules.lessons" })
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...toCard(data),
    description: data.description,
    isPublished: data.is_published,
    instructorId: data.instructor_id,
    headline: data.instructors?.headline ?? "",
    bio: data.instructors?.bio ?? "",
    modules: data.modules,
  };
});
export type Course = NonNullable<Awaited<ReturnType<typeof getCourse>>>;
