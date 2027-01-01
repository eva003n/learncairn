import type { Metadata } from "next";
import { Badge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { requireRole } from "@/features/auth/queries";
import { getOwnCourses } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Studio" };

export default async function StudioPage() {
  const viewer = await requireRole("instructor", "/studio");
  const courses = await getOwnCourses(viewer);
  if (courses.length === 0) {
    return (
      <>
        <h1 className="text-h1">Studio</h1>
        <p className="mt-6 mb-6 text-lesson">You haven&apos;t created a course yet. Start with a title and a short summary.</p>
        <ButtonLink href="/studio/courses/new" variant="primary">New course</ButtonLink>
      </>
    );
  }
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-h1">Studio</h1>
        <ButtonLink href="/studio/courses/new" variant="primary">New course</ButtonLink>
      </div>
      <ul className="flex flex-col gap-6">
        {courses.map((course) => (
          <li key={course.id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-h3">{course.title}</h2>
              <p className="mt-2 flex items-center gap-3 text-small text-muted">
                <Badge status={course.is_published ? "Published" : "Draft"} />
                {course.enrollment_count.toLocaleString("en")} enrolled
              </p>
            </div>
            <ButtonLink href={`/studio/courses/${course.id}`} aria-label={`Edit ${course.title}`} className="shrink-0 self-start sm:self-center">Edit</ButtonLink>
          </li>
        ))}
      </ul>
    </>
  );
}
