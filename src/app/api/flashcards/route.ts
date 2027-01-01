import { completeJson, TutorError } from "@/features/tutor/groq";
import { flashcardMessages } from "@/features/tutor/prompt";
import { claimLesson } from "@/features/tutor/queries";
import { cardsJsonSchema, cardsSchema, lessonIdSchema } from "@/features/tutor/schemas";

export const maxDuration = 60;

/** Makes a set of flashcards from one lesson. It replaces the learner's last set. */
export async function POST(request: Request) {
  const parsed = lessonIdSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "failed" }, { status: 400 });
  const { lessonId } = parsed.data;
  try {
    const lesson = await claimLesson(lessonId);
    if (!lesson) return Response.json({ error: "failed" }, { status: 404 });
    const reply = await completeJson(flashcardMessages(lesson), "flashcards", cardsJsonSchema, request.signal);
    const cards = cardsSchema.parse((reply as { cards?: unknown } | null)?.cards);
    const { error } = await lesson.supabase
      .from("flashcard_sets").upsert({ lesson_id: lessonId, cards }, { onConflict: "learner_id,lesson_id" });
    if (error) throw error;
    return Response.json({ cards });
  } catch (error) {
    const problem = error instanceof TutorError ? error.problem : "failed";
    if (problem === "failed") console.error("flashcards", error);
    return Response.json({ error: problem }, { status: problem === "limit" ? 429 : problem === "timeout" ? 504 : 500 });
  }
}
