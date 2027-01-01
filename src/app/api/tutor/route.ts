import { streamAnswer, TutorError } from "@/features/tutor/groq";
import { finishAnswer, tutorMessages, visibleAnswer } from "@/features/tutor/prompt";
import { claimLesson, getTutorHistory } from "@/features/tutor/queries";
import { askSchema, type TutorEvent } from "@/features/tutor/schemas";

export const maxDuration = 60;

const problemOf = (error: unknown): TutorEvent => {
  if (!(error instanceof TutorError) || error.problem === "failed") console.error("tutor", error);
  return { error: error instanceof TutorError ? error.problem : "failed" };
};

/** Streams an answer about one lesson, one JSON event per line, then saves it to the chat. */
export async function POST(request: Request) {
  const parsed = askSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "failed" }, { status: 400 });
  const { lessonId, question } = parsed.data;

  let lesson, history;
  try {
    lesson = await claimLesson(lessonId);
    if (!lesson) return Response.json({ error: "failed" }, { status: 404 });
    history = await getTutorHistory(lessonId, 6);
  } catch (error) {
    const event = problemOf(error);
    return Response.json(event, { status: "error" in event && event.error === "limit" ? 429 : 500 });
  }

  const { supabase, title, body } = lesson;
  const messages = tutorMessages({ title, body }, history, question);
  const closed = new AbortController();
  const stopped = AbortSignal.any([request.signal, closed.signal]);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: TutorEvent) => {
        if (!stopped.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      let full = "";
      let sent = 0;
      let problem: TutorEvent | null = null;
      try {
        for await (const text of streamAnswer(messages, stopped)) {
          full += text;
          const visible = visibleAnswer(full);
          if (visible.length > sent) {
            send({ text: visible.slice(sent) });
            sent = visible.length;
          }
        }
      } catch (error) {
        if (!stopped.aborted) problem = problemOf(error);
      }
      const answer = finishAnswer(full, body);
      if (!problem && !answer.text && !stopped.aborted) problem = problemOf(new TutorError("failed", "Empty answer"));
      // A failed question isn't saved, so trying again doesn't repeat it. A stopped answer keeps what was written.
      if (!problem && answer.text) {
        const { error } = await supabase.from("tutor_messages").insert([
          { lesson_id: lessonId, role: "user", content: question, source: null },
          { lesson_id: lessonId, role: "assistant", content: answer.text.slice(0, 8000), source: answer.source },
        ]);
        if (error) console.error("tutor save", error);
      }
      send(problem ?? { done: true, source: answer.source });
      if (!stopped.aborted) controller.close();
    },
    cancel: () => closed.abort(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
