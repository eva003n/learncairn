import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/auth/queries";
import { LessonForm } from "@/features/lessons/lesson-form";
import { ResourceManager } from "@/features/lessons/resource-manager";
import { getOwnLesson } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Edit lesson" };

export default async function EditLessonPage({ params }: PageProps<"/studio/lessons/[id]">) {
  const { id } = await params;
  const viewer = await requireRole("instructor", `/studio/lessons/${id}`);
  const lesson = await getOwnLesson(viewer, id);
  if (!lesson) notFound();
  const course = lesson.modules.courses;
  return (
    <div className="mx-auto max-w-228">
      <p><Link href={`/studio/courses/${course.id}`} className="link inline-flex min-h-11 items-center">Back to {course.title}</Link></p>
      <LessonForm
        key={lesson.id}
        lessonId={lesson.id}
        heading={lesson.title}
        isPublished={lesson.is_published}
        moduleIsPublished={lesson.modules.is_published}
        initial={{
          title: lesson.title,
          videoUrl: lesson.lesson_contents?.video_url ?? "",
          body: lesson.lesson_contents?.body_markdown ?? "",
        }}
      />
      <ResourceManager lessonId={lesson.id} resources={lesson.lesson_resources} />
    </div>
  );
}
