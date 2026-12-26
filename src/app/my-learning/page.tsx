import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { requireRole } from "@/features/auth/queries";
import { getMyCourses } from "@/features/enrollment/queries";
import { plural } from "@/lib/text";

export const metadata: Metadata = { title: "My Learning" };

export default async function MyLearningPage() {
  const viewer = await requireRole("learner", "/my-learning");
  const courses = await getMyCourses(viewer);
  return (
    <>
      <h1 className="text-h1">My Learning</h1>
      {courses.length === 0 ? (
        <>
          <p className="mt-6 mb-6 text-lesson">You haven&apos;t enrolled in any courses yet. Browse the catalog to find one.</p>
          <ButtonLink href="/courses" variant="primary">Browse courses</ButtonLink>
        </>
      ) : (
        <ul className="mt-6 flex flex-col gap-6">
          {courses.map((course) => (
            <li key={course.id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-h3">{course.title}</h2>
                <p className="mt-1">By {course.instructor}</p>
                <p className="mt-1 text-small text-muted">{plural(course.moduleCount, "module")}, {plural(course.lessonCount, "lesson")}</p>
              </div>
              <ButtonLink href={`/courses/${course.slug}`} aria-label={`Open course: ${course.title}`} className="shrink-0 self-start sm:self-center">Open course</ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
