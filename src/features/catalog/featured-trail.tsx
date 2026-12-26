import Link from "next/link";
import { plural } from "@/lib/text";
import type { Course } from "./queries";

// Where each circle sits, in pixels from the left. Circles are 56px wide.
const OFFSETS = [4, 76, 24];
const CENTRE = 28;

/** The newest course drawn as a winding path. Decorative lines only: the list carries the order. */
export function FeaturedTrail({ course }: { course: Course }) {
  const steps = course.modules.filter((module) => module.lessons.length > 0).slice(0, OFFSETS.length);
  return (
    <section className="card sm:p-8" aria-labelledby="featured">
      <h2 id="featured" className="text-h2">
        <Link href={`/courses/${course.slug}`} className="link">{course.title}</Link>
      </h2>
      <p className="text-small text-muted">A course by {course.instructor}</p>
      <ol className="mt-6">
        {steps.map((module, index) => {
          const from = OFFSETS[index] + CENTRE;
          const next = steps[index + 1] ? OFFSETS[index + 1] + CENTRE : null;
          const hidden = module.lessons.length - 2;
          return (
            <li key={module.title} className="relative min-h-42 pb-6 pl-38">
              <svg
                viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true"
                className="absolute top-7 left-0 h-full w-40 text-primary" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
              >
                {next === null ? (
                  <>
                    <path d={`M${from} 0V46`} vectorEffect="non-scaling-stroke" />
                    <path d={`M${from} 52V80`} vectorEffect="non-scaling-stroke" strokeDasharray="2 10" />
                  </>
                ) : (
                  <path d={`M${from} 0C${from} 50 ${next} 50 ${next} 100`} vectorEffect="non-scaling-stroke" />
                )}
              </svg>
              <span
                aria-hidden="true"
                style={{ left: OFFSETS[index] }}
                className="absolute top-0 z-1 flex size-14 items-center justify-center rounded-full border-3 border-primary bg-card text-2xl font-bold text-primary"
              >
                {index + 1}
              </span>
              <h3 className="text-h3">{module.title}</h3>
              <ul className="text-small text-muted *:mt-1">
                {module.lessons.slice(0, 2).map((lesson, lessonIndex) => (
                  <li key={lesson.id}>{index + 1}.{lessonIndex + 1} {lesson.title}</li>
                ))}
                {hidden > 0 ? <li>and {hidden} more {hidden === 1 ? "lesson" : "lessons"}</li> : null}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="sr-only">{plural(course.moduleCount, "module")} in total.</p>
    </section>
  );
}
