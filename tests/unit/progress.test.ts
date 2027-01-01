import { describe, expect, it } from "vitest";
import { courseProgress, type Records } from "@/features/progress/progress";

const module_ = (id: string, lessons: number, quiz: boolean) => ({
  id, title: id,
  lessons: Array.from({ length: lessons }, (_, index) => ({ id: `${id}${index + 1}`, title: `${id} ${index + 1}` })),
  quizzes: quiz ? { id: `${id}q` } : null,
});
const course = { slug: "sql", modules: [module_("a", 4, true), module_("b", 3, true), module_("c", 3, false)] };
const records = (lessons: string[], quizzes: string[] = []): Records => ({ lessons: new Set(lessons), quizzes: new Map(quizzes.map((id) => [id, 80])) });
const A = ["a1", "a2", "a3", "a4"], B = ["b1", "b2", "b3"], C = ["c1", "c2", "c3"];

describe("course progress", () => {
  it("counts lessons and quizzes as equal steps", () => {
    const half = courseProgress(course, records([...A, "b1"], ["aq"]));
    expect(half).toMatchObject({ percent: 50, finishedModules: 1, moduleCount: 3, quizCount: 2 });
    expect(half.modules.map((m) => m.percent)).toEqual([100, 25, 0]);
    expect(half.next?.id).toBe("b2");
    expect(courseProgress(course, records([...A, "b1", "b2"], ["aq"])).percent).toBe(58);
  });

  it("doesn't finish a module until its quiz is passed", () => {
    const progress = courseProgress(course, records([...A, ...B, ...C], ["aq"]));
    expect(progress).toMatchObject({ percent: 91, finished: false, finishedModules: 2 });
    expect(progress.next).toMatchObject({ kind: "quiz", href: "/courses/sql/quizzes/bq" });
  });

  it("finishes only when everything is done", () => {
    expect(courseProgress(course, records([...A, ...B, ...C], ["aq", "bq"]))).toMatchObject({ percent: 100, finished: true, next: undefined });
  });

  it("ignores records for lessons that are no longer published", () => {
    expect(courseProgress(course, records(["gone", "a1"])).percent).toBe(8);
  });

  it("handles an empty course and an empty module", () => {
    expect(courseProgress({ slug: "x", modules: [] })).toMatchObject({ percent: 0, finished: false });
    expect(courseProgress({ slug: "x", modules: [module_("a", 1, false), module_("b", 0, false)] }, records(["a1"])))
      .toMatchObject({ percent: 100, finished: true, moduleCount: 1 });
  });
});
