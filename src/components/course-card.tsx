import Link from "next/link";
import type { CourseCardData } from "@/features/catalog/queries";
import { levelLabel, plural } from "@/lib/text";

export function CourseCard({ course, heading: Heading }: { course: CourseCardData; heading: "h2" | "h3" }) {
  return (
    <article className="card flex h-full flex-col">
      <p className="text-small text-muted">{course.category}</p>
      <Heading className="mt-2 text-h3">
        <Link href={`/courses/${course.slug}`} className="link">{course.title}</Link>
      </Heading>
      <p className="mt-2 mb-4">{course.summary}</p>
      <div className="mt-auto text-small text-muted *:leading-6">
        <p className="text-foreground">By {course.instructor}</p>
        <p>{levelLabel(course.level)}</p>
        <p>{plural(course.moduleCount, "module")}, {plural(course.lessonCount, "lesson")}</p>
        <p>{course.enrollmentCount.toLocaleString("en")} enrolled</p>
      </div>
    </article>
  );
}

export function CourseGrid({ courses, heading }: { courses: CourseCardData[]; heading: "h2" | "h3" }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <li key={course.id} className="min-w-0"><CourseCard course={course} heading={heading} /></li>
      ))}
    </ul>
  );
}
