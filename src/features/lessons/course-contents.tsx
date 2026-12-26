import Link from "next/link";
import { Trail, TrailStep } from "@/components/trail";
import type { Course } from "@/features/catalog/queries";

export function CourseContents({ course, currentId }: { course: Course; currentId: string }) {
  return (
    <nav aria-label="Course contents">
      <Trail>
        {course.modules.map((module, index) => (
          <TrailStep key={module.id} number={index + 1} small>
            <div className="pb-4 pl-11 group-last:pb-0">
              <p className="py-1 font-bold">{module.title}</p>
              <ol>
                {module.lessons.map((lesson, lessonIndex) => {
                  const current = lesson.id === currentId;
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/courses/${course.slug}/lessons/${lesson.id}`}
                        aria-current={current ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-2 rounded-control border px-2 py-1 text-small ${
                          current ? "border-primary bg-card font-bold text-foreground" : "border-transparent text-primary hover:underline"
                        }`}
                      >
                        <span className="shrink-0">{index + 1}.{lessonIndex + 1}</span>
                        <span className="min-w-0">{lesson.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </TrailStep>
        ))}
      </Trail>
    </nav>
  );
}
