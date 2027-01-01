"use server";

import { getViewer } from "@/features/auth/queries";
import { failure, success, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { lessonIdSchema } from "./schemas";

export async function clearChat(lessonId: string): Promise<FormState> {
  const viewer = await getViewer();
  const parsed = lessonIdSchema.safeParse({ lessonId });
  const problem = "The chat wasn't cleared. Try again.";
  if (!viewer || !parsed.success) return failure(problem);
  const supabase = await createClient();
  const { error } = await supabase
    .from("tutor_messages").delete().eq("lesson_id", parsed.data.lessonId).eq("learner_id", viewer.id);
  if (!error) return success();
  console.error("clearChat", error);
  return failure(problem);
}
