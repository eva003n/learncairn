"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { getViewer } from "@/features/auth/queries";
import { failure, invalid, NOT_FOUND, SAVE_FAILED, success, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { confirmUploadSchema, FILE_TYPES, lessonSchema, MAX_FILE_BYTES, uploadSchema } from "./schemas";

const BUCKET = "lesson-resources";
const UPLOAD_FAILED = "The upload didn't finish. Check your connection and try again.";
const ALLOWED_TYPES = Object.values(FILE_TYPES).map((type) => type.mime);

async function instructorClient() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/studio");
  return viewer.role === "instructor" ? createClient() : null;
}

export async function saveLesson(_state: FormState, data: FormData): Promise<FormState> {
  const supabase = await instructorClient();
  if (!supabase) return failure(NOT_FOUND);
  const parsed = lessonSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error, "Your changes weren't saved. Fix the marked fields.");
  const { lessonId, title, videoUrl, body } = parsed.data;

  const content = await supabase
    .from("lesson_contents")
    .update({ body_markdown: body, video_url: videoUrl || null })
    .eq("lesson_id", lessonId).select("lesson_id").maybeSingle();
  if (content.error) {
    console.error("saveLesson", content.error);
    return failure(SAVE_FAILED);
  }
  if (!content.data) return failure(NOT_FOUND);
  const lesson = await supabase.from("lessons").update({ title }).eq("id", lessonId).select("id").maybeSingle();
  if (lesson.error || !lesson.data) {
    console.error("saveLesson title", lesson.error);
    return failure(SAVE_FAILED);
  }
  revalidatePath("/", "layout");
  return success("Lesson saved.");
}

type UploadTicket = { ok: true; path: string; token: string } | { ok: false; message: string };

/** Storage checks that the signed-in user owns the lesson before it signs the address. */
export async function requestUpload(input: z.input<typeof uploadSchema>): Promise<UploadTicket> {
  const supabase = await instructorClient();
  if (!supabase) return { ok: false, message: NOT_FOUND };
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  // The path never contains the file name, which the browser controls.
  const path = `${parsed.data.lessonId}/${crypto.randomUUID()}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) {
    console.error("requestUpload", error);
    return { ok: false, message: UPLOAD_FAILED };
  }
  return { ok: true, path, token: data.token };
}

export async function confirmUpload(input: z.input<typeof confirmUploadSchema>): Promise<FormState> {
  const supabase = await instructorClient();
  if (!supabase) return failure(NOT_FOUND);
  const parsed = confirmUploadSchema.safeParse(input);
  if (!parsed.success) return failure(UPLOAD_FAILED);
  const { lessonId, fileName, path } = parsed.data;

  // Size and type come from Storage, not from the browser.
  const { data: file, error: fileError } = await supabase.storage.from(BUCKET).info(path);
  const size = file?.size ?? 0;
  const mime = file?.contentType?.split(";")[0] ?? "";
  if (fileError || size < 1 || size > MAX_FILE_BYTES || !ALLOWED_TYPES.includes(mime)) {
    console.error("confirmUpload info", fileError ?? { size, mime });
    return failure(UPLOAD_FAILED);
  }
  const { error } = await supabase.from("lesson_resources").insert({
    lesson_id: lessonId, storage_path: path, file_name: fileName, mime_type: mime, size_bytes: size,
  });
  if (error) {
    console.error("confirmUpload", error);
    return failure(UPLOAD_FAILED);
  }
  revalidatePath("/", "layout");
  return success(`${fileName} added.`);
}

export async function removeResource(id: string): Promise<FormState> {
  const supabase = await instructorClient();
  if (!supabase) return failure(NOT_FOUND);
  const { data: resource, error: readError } = await supabase
    .from("lesson_resources").select("storage_path, file_name").eq("id", id).maybeSingle();
  if (readError || !resource) return failure(NOT_FOUND);

  const { error: fileError } = await supabase.storage.from(BUCKET).remove([resource.storage_path]);
  if (fileError) {
    console.error("removeResource file", fileError);
    return failure("The file wasn't removed. Try again.");
  }
  const { data, error } = await supabase.from("lesson_resources").delete().eq("id", id).select("id").maybeSingle();
  if (error) {
    console.error("removeResource", error);
    return failure("The file wasn't removed. Try again.");
  }
  if (!data) return failure(NOT_FOUND);
  revalidatePath("/", "layout");
  return success(`${resource.file_name} removed.`);
}
