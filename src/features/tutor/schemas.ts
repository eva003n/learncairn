import { z } from "zod";

export const MAX_QUESTION = 1000;
export const askSchema = z.object({ lessonId: z.uuid(), question: z.string().trim().min(1).max(MAX_QUESTION) });
export const lessonIdSchema = z.object({ lessonId: z.uuid() });

const side = (max: number) => z.string().trim().min(1).transform((text) => text.slice(0, max));
export const cardsSchema = z
  .array(z.object({ front: side(300), back: side(600) }))
  .min(1)
  .transform((cards) => cards.slice(0, 8));
export type Flashcard = z.output<typeof cardsSchema>[number];

const text = { type: "string" };
/** The same shape for Groq's strict mode: every field required, nothing extra. */
export const cardsJsonSchema = {
  type: "object",
  properties: {
    cards: {
      type: "array",
      items: { type: "object", properties: { front: text, back: text }, required: ["front", "back"], additionalProperties: false },
    },
  },
  required: ["cards"],
  additionalProperties: false,
};

export type TutorMessage = { role: "user" | "assistant"; content: string; source: string | null };
/** One line of the tutor's reply stream. */
export type TutorEvent =
  | { text: string }
  | { done: true; source: string | null }
  | { error: "timeout" | "limit" | "failed" };
