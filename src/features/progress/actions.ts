"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getViewer } from "@/features/auth/queries";
import { failure, SAVE_FAILED, success, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({ lessonId: z.uuid(), on: z.boolean() });
const noteSchema = z.object({ lessonId: z.uuid(), body: z.string().max(5000) });
const SIGNED_OUT = "You're signed out. Log in again to save your work.";

async function toggle(table: "lesson_progress" | "lesson_bookmarks", input: z.input<typeof toggleSchema>): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return failure(SIGNED_OUT);
  const parsed = toggleSchema.safeParse(input);
  if (!parsed.success) return failure(SAVE_FAILED);
  const { lessonId, on } = parsed.data;
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from(table).upsert({ lesson_id: lessonId }, { onConflict: "learner_id,lesson_id", ignoreDuplicates: true })
    : await supabase.from(table).delete().eq("lesson_id", lessonId).eq("learner_id", viewer.id);
  if (error) {
    console.error(table, error);
    return failure(SAVE_FAILED);
  }
  revalidatePath("/", "layout");
  return success();
}

export async function setComplete(input: z.input<typeof toggleSchema>) {
  return toggle("lesson_progress", input);
}

export async function setBookmark(input: z.input<typeof toggleSchema>) {
  return toggle("lesson_bookmarks", input);
}

/** Runs on every pause in typing, so it doesn't refresh the page. */
export async function saveNote(input: z.input<typeof noteSchema>): Promise<FormState> {
  if (!(await getViewer())) return failure(SIGNED_OUT);
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return failure(SAVE_FAILED);
  const supabase = await createClient();
  const { error } = await supabase
    .from("lesson_notes")
    .upsert({ lesson_id: parsed.data.lessonId, body: parsed.data.body }, { onConflict: "learner_id,lesson_id" });
  if (error) {
    console.error("saveNote", error);
    return failure(SAVE_FAILED);
  }
  return success();
}
