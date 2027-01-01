import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getTutorHistory } from "@/features/tutor/queries";
import { cardsSchema } from "@/features/tutor/schemas";

/** Everything the learner has saved for one lesson. RLS limits each query to their own rows. */
export async function getStudy(lessonId: string) {
  const supabase = await createClient();
  const [bookmark, note, cards, messages] = await Promise.all([
    supabase.from("lesson_bookmarks").select("lesson_id").eq("lesson_id", lessonId).maybeSingle(),
    supabase.from("lesson_notes").select("body").eq("lesson_id", lessonId).maybeSingle(),
    supabase.from("flashcard_sets").select("cards").eq("lesson_id", lessonId).maybeSingle(),
    getTutorHistory(lessonId, 50),
  ]);
  for (const { error } of [bookmark, note, cards]) if (error) throw error;
  const parsed = cardsSchema.safeParse(cards.data?.cards);
  return {
    bookmarked: bookmark.data !== null,
    note: note.data?.body ?? "",
    cards: parsed.success ? parsed.data : [],
    messages,
  };
}
