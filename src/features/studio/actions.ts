"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { getViewer } from "@/features/auth/queries";
import { failure, invalid, NOT_FOUND, SAVE_FAILED, success, type FormState } from "@/lib/form-state";
import { slugify, withRandomSuffix } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import {
  addItemSchema, courseSchema, deleteItemSchema, profileSchema, publishSchema, renameModuleSchema, reorderSchema,
} from "./schemas";

// RLS decides what may change. A blocked update returns no row instead of an
// error, so every write asks for the row back and treats "no row" as not found.

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

async function requireInstructor() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/studio");
  return viewer.role === "instructor" ? { viewer, supabase: await createClient() } : null;
}

function saveFailed(action: string, error: unknown): FormState {
  console.error(action, error);
  return failure(SAVE_FAILED);
}

const refresh = () => revalidatePath("/", "layout");

export async function createCourse(_state: FormState, data: FormData): Promise<FormState> {
  const session = await requireInstructor();
  if (!session) return failure(NOT_FOUND);
  const parsed = courseSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);

  const slug = slugify(parsed.data.title);
  const insert = (value: string) =>
    session.supabase.from("courses").insert({ ...parsed.data, slug: value }).select("id").single();
  let result = await insert(slug || withRandomSuffix(slug));
  if (result.error?.code === UNIQUE_VIOLATION) result = await insert(withRandomSuffix(slug));
  if (result.error) return saveFailed("createCourse", result.error);
  refresh();
  redirect(`/studio/courses/${result.data.id}`);
}

export async function updateCourse(id: string, _state: FormState, data: FormData): Promise<FormState> {
  const session = await requireInstructor();
  if (!session) return failure(NOT_FOUND);
  const parsed = courseSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);

  const { data: row, error } = await session.supabase
    .from("courses").update(parsed.data).eq("id", id).select("id").maybeSingle();
  if (error) return saveFailed("updateCourse", error);
  if (!row) return failure(NOT_FOUND);
  refresh();
  return success("Details saved.");
}

export async function setPublished(input: z.input<typeof publishSchema>): Promise<FormState> {
  const session = await requireInstructor();
  const parsed = publishSchema.safeParse(input);
  if (!session || !parsed.success) return failure(NOT_FOUND);
  const { kind, id, published } = parsed.data;
  const { supabase, viewer } = session;

  if (kind === "course" && published) {
    const { data, error } = await supabase
      .from("courses")
      .select("id, modules!inner(id, lessons!inner(id))")
      .eq("id", id)
      .eq("instructor_id", viewer.id)
      .eq("modules.is_published", true)
      .eq("modules.lessons.is_published", true)
      .maybeSingle();
    if (error) return saveFailed("setPublished", error);
    if (!data) return failure("You can publish this course once it has a published lesson in a published module.");
  }

  const table = kind === "course" ? "courses" : kind === "module" ? "modules" : "lessons";
  const { data, error } = await supabase
    .from(table).update({ is_published: published }).eq("id", id).select("title").maybeSingle();
  if (error) return saveFailed("setPublished", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  return success(`${data.title} is ${published ? "published" : "now a draft"}.`);
}

export async function addItem(input: z.input<typeof addItemSchema>): Promise<FormState> {
  const session = await requireInstructor();
  if (!session) return failure(NOT_FOUND);
  const parsed = addItemSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { kind, parentId, title } = parsed.data;

  const insert = () =>
    kind === "module"
      ? session.supabase.from("modules").insert({ course_id: parentId, title }).select("id").single()
      : session.supabase.from("lessons").insert({ module_id: parentId, title }).select("id").single();
  let result = await insert();
  // Two inserts at the same moment can pick the same position. The second one tries again.
  if (result.error?.code === UNIQUE_VIOLATION) result = await insert();
  if (result.error?.code === "42501") return failure(NOT_FOUND);
  if (result.error) return saveFailed("addItem", result.error);
  refresh();
  return success(`${title} added.`);
}

export async function renameModule(input: z.input<typeof renameModuleSchema>): Promise<FormState> {
  const session = await requireInstructor();
  if (!session) return failure(NOT_FOUND);
  const parsed = renameModuleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, title } = parsed.data;
  const { data, error } = await session.supabase
    .from("modules").update({ title }).eq("id", id).select("id").maybeSingle();
  if (error) return saveFailed("renameModule", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  return success("Module renamed.");
}

export async function reorder(input: z.input<typeof reorderSchema>): Promise<FormState> {
  const session = await requireInstructor();
  const parsed = reorderSchema.safeParse(input);
  if (!session || !parsed.success) return failure(SAVE_FAILED);
  const { kind, parentId, ids } = parsed.data;
  const { error } =
    kind === "module"
      ? await session.supabase.rpc("reorder_modules", { p_course_id: parentId, p_ids: ids })
      : await session.supabase.rpc("reorder_lessons", { p_module_id: parentId, p_ids: ids });
  if (error) return saveFailed("reorder", error);
  refresh();
  return success();
}

type Client = Awaited<ReturnType<typeof createClient>>;

/** Deleting rows leaves files behind, so files go first. RLS lets only the owner remove them. */
async function removeFiles(supabase: Client, column: "lesson_id" | "lessons.module_id" | "lessons.modules.course_id", id: string) {
  const { data, error } = await supabase
    .from("lesson_resources")
    .select("storage_path, lessons!inner(module_id, modules!inner(course_id))")
    .eq(column, id);
  if (error) return error;
  if (data.length === 0) return null;
  const removed = await supabase.storage.from("lesson-resources").remove(data.map((row) => row.storage_path));
  return removed.error;
}

export async function deleteItem(input: z.input<typeof deleteItemSchema>): Promise<FormState> {
  const session = await requireInstructor();
  const parsed = deleteItemSchema.safeParse(input);
  if (!session || !parsed.success) return failure(NOT_FOUND);
  const { kind, id } = parsed.data;
  const { supabase } = session;

  const fileError = await removeFiles(supabase, kind === "module" ? "lessons.module_id" : "lesson_id", id);
  if (fileError) return saveFailed("deleteItem files", fileError);
  const { data, error } = await supabase
    .from(kind === "module" ? "modules" : "lessons").delete().eq("id", id).select("title").maybeSingle();
  if (error) return saveFailed("deleteItem", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  return success(`${data.title} deleted.`);
}

export async function deleteCourse(id: string): Promise<FormState> {
  const session = await requireInstructor();
  if (!session) return failure(NOT_FOUND);
  const { supabase, viewer } = session;

  // Check first, so files aren't removed from a course that can't be deleted.
  const { data: course, error: readError } = await supabase
    .from("courses").select("is_published, enrollment_count").eq("id", id).eq("instructor_id", viewer.id).maybeSingle();
  if (readError || !course) return failure(NOT_FOUND);
  if (course.is_published || course.enrollment_count > 0) {
    return failure("Only drafts that nobody has enrolled in can be deleted.");
  }
  const fileError = await removeFiles(supabase, "lessons.modules.course_id", id);
  if (fileError) return saveFailed("deleteCourse files", fileError);
  const { data, error } = await supabase.from("courses").delete().eq("id", id).select("id").maybeSingle();
  if (error?.code === FOREIGN_KEY_VIOLATION) return failure("Only drafts that nobody has enrolled in can be deleted.");
  if (error) return saveFailed("deleteCourse", error);
  if (!data) return failure(NOT_FOUND);
  refresh();
  redirect("/studio");
}

export async function saveProfile(_state: FormState, data: FormData): Promise<FormState> {
  const session = await requireInstructor();
  if (!session) return failure(NOT_FOUND);
  const parsed = profileSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);
  const { displayName, headline, bio } = parsed.data;
  const { supabase, viewer } = session;

  const [profile, instructor] = await Promise.all([
    supabase.from("profiles").update({ display_name: displayName }).eq("id", viewer.id).select("id").maybeSingle(),
    supabase.from("instructors").update({ headline, bio }).eq("id", viewer.id).select("id").maybeSingle(),
  ]);
  if (profile.error || instructor.error) return saveFailed("saveProfile", profile.error ?? instructor.error);
  if (!profile.data || !instructor.data) return failure(SAVE_FAILED);
  refresh();
  return success("Profile saved.");
}
