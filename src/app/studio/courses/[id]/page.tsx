import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/queries";
import { getCategories } from "@/features/catalog/queries";
import { CourseForm } from "@/features/studio/course-form";
import { DeleteCourse } from "@/features/studio/delete-course";
import { ModuleEditor } from "@/features/studio/module-editor";
import { CourseHeading } from "@/features/studio/publish-controls";
import { getOwnCourse } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Edit course" };

export default async function EditCoursePage({ params }: PageProps<"/studio/courses/[id]">) {
  const { id } = await params;
  const viewer = await requireRole("instructor", `/studio/courses/${id}`);
  const [course, categories] = await Promise.all([getOwnCourse(viewer, id), getCategories()]);
  if (!course) notFound();
  const canPublish = course.modules.some(
    (module) => module.is_published && module.lessons.some((lesson) => lesson.is_published),
  );
  return (
    <>
      <p><Link href="/studio" className="link inline-flex min-h-11 items-center">Back to Studio</Link></p>
      <CourseHeading course={course} canPublish={canPublish} />
      <section className="card" aria-labelledby="details">
        <h2 id="details" className="mb-4 text-h2">Details</h2>
        <CourseForm course={course} categories={categories} />
      </section>
      <ModuleEditor courseId={course.id} modules={course.modules} />
      {!course.is_published && course.enrollment_count === 0 ? <DeleteCourse id={course.id} title={course.title} /> : null}
    </>
  );
}
