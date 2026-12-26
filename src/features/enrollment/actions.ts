"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/features/auth/queries";
import { failure, type FormState } from "@/lib/form-state";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";
import { enrollSchema } from "./schemas";

export async function enroll(_state: FormState, data: FormData): Promise<FormState> {
  const returnTo = safePath(data.get("returnTo"), "/my-learning");
  const parsed = enrollSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return failure("This course isn't available.");
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  if (viewer.role !== "learner") return failure("Enroll with a learner account.");

  const supabase = await createClient();
  // A repeated enrollment is ignored. RLS rejects drafts and anyone who isn't a learner.
  const { error } = await supabase
    .from("enrollments")
    .upsert({ course_id: parsed.data.courseId }, { onConflict: "learner_id,course_id", ignoreDuplicates: true });
  if (error) {
    if (error.code === "42501" || error.code === "23503") return failure("This course isn't available.");
    console.error("enroll", error);
    return failure("You weren't enrolled. Try again.");
  }
  revalidatePath("/", "layout");
  redirect(returnTo);
}
