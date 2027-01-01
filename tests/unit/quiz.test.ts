import { describe, expect, it } from "vitest";
import { formatClock, formatDuration, neededToPass, questionSchema, settingsSchema } from "@/features/quizzes/schemas";

const id = "c0000000-0000-4000-8000-000000000001";
const question = { quizId: id, questionId: null, prompt: "Q?", options: ["a", "b"], correct: 0, explanation: "" };
const problems = (input: object) => {
  const result = questionSchema.safeParse({ ...question, ...input });
  return result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
};

describe("question form", () => {
  it("accepts a complete question", () => expect(problems({})).toEqual([]));
  it.each([
    [{ prompt: "  " }, ["prompt"]],
    [{ options: ["a", " "] }, ["options"]],
    [{ options: ["a", "a "] }, ["options"]],
    [{ correct: null }, ["correct"]],
    [{ correct: 2 }, ["correct"]],
    [{ options: ["a"] }, ["options"]],
    [{ explanation: "x".repeat(1001) }, ["explanation"]],
  ])("rejects %o", (input, fields) => expect(problems(input)).toEqual(expect.arrayContaining(fields)));
});

describe("quiz settings", () => {
  const settings = { quizId: id, time_limit_minutes: "10", pass_mark: "70", questions_per_attempt: "5", max_attempts: "3" };
  it("turns form text into numbers, and unlimited into null", () => {
    expect(settingsSchema.parse(settings)).toMatchObject({ time_limit_minutes: 10, max_attempts: 3 });
    expect(settingsSchema.parse({ ...settings, max_attempts: "unlimited" }).max_attempts).toBeNull();
  });
  it.each([{ time_limit_minutes: "0" }, { time_limit_minutes: "181" }, { pass_mark: "101" }, { pass_mark: "" }, { questions_per_attempt: "2.5" }, { max_attempts: "0" }])(
    "rejects %o", (input) => expect(settingsSchema.safeParse({ ...settings, ...input }).success).toBe(false));
});

it("works out how many right answers a pass needs", () => {
  expect([[70, 5], [80, 5], [67, 3], [66, 3], [100, 7], [1, 5]].map(([mark, count]) => neededToPass(mark, count))).toEqual([4, 4, 3, 2, 7, 1]);
});

it("formats times", () => {
  expect([582, 60, 9.2, 0, -3, 3700].map(formatClock)).toEqual(["9:42", "1:00", "0:10", "0:00", "0:00", "1:01:40"]);
  expect([485_000, 600_000, 9_000, 0].map(formatDuration)).toEqual(["8 min 5 s", "10 min", "9 s", "0 s"]);
});
