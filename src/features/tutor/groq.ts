import "server-only";
import type { ChatMessage } from "./prompt";

const URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-20b";
const FIRST_WORD_MS = 15_000;
const BETWEEN_WORDS_MS = 10_000;
const WHOLE_ANSWER_MS = 45_000;

export type TutorProblem = "timeout" | "limit" | "failed";
export class TutorError extends Error {
  constructor(readonly problem: TutorProblem, detail: string = problem) {
    super(detail);
  }
}

/** Calls Groq. The key stays on the server: this file can't be imported by browser code. */
async function request(body: object, signal: AbortSignal): Promise<Response> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new TutorError("failed", "GROQ_API_KEY is not set");
  const response = await fetch(URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      reasoning_effort: "low",
      include_reasoning: false,
      ...body,
    }),
    signal,
    cache: "no-store",
  });
  if (response.ok) return response;
  const detail = (await response.text().catch(() => "")).slice(0, 300);
  throw new TutorError(response.status === 429 ? "limit" : "failed", `Groq ${response.status}: ${detail}`);
}

function asProblem(error: unknown, timedOut: boolean): TutorError {
  if (timedOut) return new TutorError("timeout");
  return error instanceof TutorError ? error : new TutorError("failed", String(error));
}

/** Yields the answer as it is written. Stops waiting if Groq goes quiet. */
export async function* streamAnswer(messages: ChatMessage[], stopped: AbortSignal): AsyncGenerator<string> {
  const quiet = new AbortController();
  const signal = AbortSignal.any([stopped, quiet.signal]);
  const whole = setTimeout(() => quiet.abort(), WHOLE_ANSWER_MS);
  let timer = setTimeout(() => quiet.abort(), FIRST_WORD_MS);
  try {
    const response = await request({ messages, stream: true, max_completion_tokens: 1500, temperature: 0.3 }, signal);
    if (!response.body) throw new TutorError("failed", "Groq sent no body");
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw new TutorError("failed", "The stream ended early");
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;
        const event = JSON.parse(data) as { error?: { message?: string }; choices?: { delta?: { content?: string } }[] };
        if (event.error) throw new TutorError("failed", event.error.message);
        const text = event.choices?.[0]?.delta?.content;
        if (!text) continue;
        clearTimeout(timer);
        timer = setTimeout(() => quiet.abort(), BETWEEN_WORDS_MS);
        yield text;
      }
    }
  } catch (error) {
    throw asProblem(error, quiet.signal.aborted);
  } finally {
    clearTimeout(timer);
    clearTimeout(whole);
  }
}

/** Groq can't stream structured output, so this waits for the whole reply. */
export async function completeJson(messages: ChatMessage[], name: string, schema: object, stopped: AbortSignal): Promise<unknown> {
  const late = AbortSignal.timeout(WHOLE_ANSWER_MS);
  try {
    const response = await request(
      {
        messages, max_completion_tokens: 2500, temperature: 0.3,
        response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
      },
      AbortSignal.any([stopped, late]),
    );
    const reply = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return JSON.parse(reply.choices?.[0]?.message?.content ?? "");
  } catch (error) {
    throw asProblem(error, late.aborted);
  }
}
