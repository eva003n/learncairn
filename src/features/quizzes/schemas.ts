import { z } from "zod";

const whole = (min: number, max: number) => {
  const message = `Enter a whole number from ${min} to ${max}.`;
  return z.string().trim().regex(/^\d{1,4}$/, message).transform(Number).pipe(z.number().min(min, message).max(max, message));
};

export const ATTEMPT_CHOICES = ["1", "2", "3", "5", "10"] as const;
export const settingsSchema = z.object({
  quizId: z.uuid(),
  time_limit_minutes: whole(1, 180),
  pass_mark: whole(1, 100),
  questions_per_attempt: whole(1, 50),
  max_attempts: z
    .enum(["unlimited", ...ATTEMPT_CHOICES], "Choose how many attempts to allow.")
    .transform((value) => (value === "unlimited" ? null : Number(value))),
});

const text = (max: number) =>
  // Browsers submit line breaks as two characters; the database limit counts one.
  z.string().transform((value) => value.replace(/\r\n/g, "\n").trim()).pipe(z.string().max(max, `Use at most ${max.toLocaleString("en")} characters.`));

export const questionSchema = z
  .object({
    quizId: z.uuid(),
    questionId: z.uuid().nullable(),
    prompt: text(500).pipe(z.string().min(1, "Write the question.")),
    options: z.array(text(300)).min(2).max(6),
    /** Counts from zero. Null until the instructor marks one. */
    correct: z.number().int().min(0).nullable(),
    explanation: text(1000),
  })
  .superRefine((value, context) => {
    const blank = value.options.findIndex((option) => option === "");
    if (blank >= 0) {
      context.addIssue({ code: "custom", path: ["options"], message: `Option ${blank + 1} is empty. Write an answer or remove it.` });
    } else if (new Set(value.options).size < value.options.length) {
      context.addIssue({ code: "custom", path: ["options"], message: "Two options are the same. Change or remove one." });
    }
    if (value.correct === null || value.correct >= value.options.length) {
      context.addIssue({ code: "custom", path: ["correct"], message: "Mark which option is correct." });
    }
  });

export const answerSchema = z.object({
  attemptId: z.uuid(),
  position: z.number().int().min(1).max(50),
  choice: z.number().int().min(1).max(6),
});

/** How many right answers a pass needs. Matches the rule in grade_attempt. */
export const neededToPass = (passMark: number, questions: number) => Math.ceil((passMark * questions) / 100);

export function formatClock(seconds: number) {
  const left = Math.max(0, Math.ceil(seconds));
  const hours = Math.floor(left / 3600);
  const minutes = Math.floor((left % 3600) / 60);
  const two = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${two(minutes)}:${two(left % 60)}` : `${minutes}:${two(left % 60)}`;
}

export function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return [minutes > 0 ? `${minutes} min` : "", seconds % 60 > 0 || minutes === 0 ? `${seconds % 60} s` : ""].filter(Boolean).join(" ");
}
