// Works out progress from a syllabus and the learner's records. A step is a
// lesson or a module's quiz. Percentages round down, so only a finished course says 100%.

type Syllabus = {
  slug: string;
  modules: { id: string; title: string; lessons: { id: string; title: string }[]; quizzes: { id: string } | null }[];
};
/** Lessons marked complete, and the score of each quiz passed. */
export type Records = { lessons: ReadonlySet<string>; quizzes: ReadonlyMap<string, number> };
export const NO_RECORDS: Records = { lessons: new Set(), quizzes: new Map() };

export type Step = {
  kind: "lesson" | "quiz";
  id: string;
  title: string;
  /** "1.2" for a lesson, empty for a quiz. */
  number: string;
  href: string;
  done: boolean;
};

const percentOf = (steps: Step[]) =>
  steps.length === 0 ? 0 : Math.floor((steps.filter((step) => step.done).length * 100) / steps.length);

export function courseProgress(course: Syllabus, records: Records = NO_RECORDS) {
  const path = `/courses/${course.slug}`;
  const modules = course.modules.map((module, index) => {
    const steps: Step[] = module.lessons.map((lesson, lessonIndex) => ({
      kind: "lesson",
      id: lesson.id,
      title: lesson.title,
      number: `${index + 1}.${lessonIndex + 1}`,
      href: `${path}/lessons/${lesson.id}`,
      done: records.lessons.has(lesson.id),
    }));
    if (module.quizzes) {
      steps.push({
        kind: "quiz",
        id: module.quizzes.id,
        title: `Module ${index + 1} quiz`,
        number: "",
        href: `${path}/quizzes/${module.quizzes.id}`,
        done: records.quizzes.has(module.quizzes.id),
      });
    }
    const percent = percentOf(steps);
    return { id: module.id, title: module.title, number: index + 1, steps, percent, finished: percent === 100 };
  });
  const steps = modules.flatMap((module) => module.steps);
  // An empty module can't be finished, so it doesn't count towards the stones.
  const counted = modules.filter((module) => module.steps.length > 0);
  return {
    modules,
    steps,
    percent: percentOf(steps),
    started: steps.some((step) => step.done),
    finished: counted.length > 0 && counted.every((module) => module.finished),
    finishedModules: counted.filter((module) => module.finished).length,
    moduleCount: counted.length,
    quizCount: steps.filter((step) => step.kind === "quiz").length,
    /** The first step that isn't done. */
    next: steps.find((step) => !step.done),
  };
}
export type CourseProgress = ReturnType<typeof courseProgress>;

export const moduleStatus = (module: { percent: number }) =>
  module.percent === 0 ? "Not started" : `${module.percent}% complete`;
