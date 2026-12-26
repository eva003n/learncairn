import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { Disclosure } from "@/components/disclosure";
import { Chevron, Lock } from "@/components/icons";
import { Markdown } from "@/components/markdown";
import { buttonClass } from "@/components/styles";
import { getViewer } from "@/features/auth/queries";
import { getCourse } from "@/features/catalog/queries";
import { EnrollButton } from "@/features/enrollment/enroll-button";
import { CourseContents } from "@/features/lessons/course-contents";
import { getLesson } from "@/features/lessons/queries";
import { ResourceRow } from "@/features/lessons/resource-row";
import { LessonVideo } from "@/features/lessons/video";

type Props = PageProps<"/courses/[slug]/lessons/[lessonId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const course = await getCourse(slug);
  const lesson = course?.modules.flatMap((module) => module.lessons).find((item) => item.id === lessonId);
  return { title: lesson?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const [course, viewer] = await Promise.all([getCourse(slug), getViewer()]);
  if (!course) notFound();
  const lesson = await getLesson(slug, lessonId, viewer);
  if (!lesson) notFound();

  const path = `/courses/${course.slug}`;
  const lessons = course.modules.flatMap((module) => module.lessons);
  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = index > 0 ? lessons[index - 1] : undefined;
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const { content } = lesson;

  return (
    <div className="lg:grid lg:grid-cols-[288px_minmax(0,720px)] lg:gap-12">
      <div className="hidden lg:block"><CourseContents course={course} currentId={lesson.id} /></div>
      <article className="min-w-0">
        <p><Link href={path} className="link inline-flex min-h-11 items-center">Back to {course.title}</Link></p>
        <Disclosure
          className="mt-4 lg:hidden"
          trigger={<>Course contents <Chevron className="size-4 group-aria-expanded/trigger:rotate-180" /></>}
          triggerClassName={buttonClass("secondary")}
          panelClassName="mt-4"
        >
          <CourseContents course={course} currentId={lesson.id} />
        </Disclosure>
        <h1 className="mt-6 mb-6 text-h1">{lesson.title}</h1>
        {lesson.isVisible && course.isPublished ? null : (
          <p className="-mt-3 mb-6 flex flex-wrap items-center gap-3 text-small text-muted">
            <Badge status="Draft" /> Only you can see this draft.
          </p>
        )}

        {content ? (
          <>
            {content.videoUrl ? <LessonVideo url={content.videoUrl} title={lesson.title} /> : null}
            {content.body.trim() ? <Markdown>{content.body}</Markdown> : content.videoUrl ? null : <p>This lesson has no text yet.</p>}
            {content.resources.length > 0 ? (
              <section className="mt-8" aria-labelledby="resources">
                <h2 id="resources" className="mb-3 text-h2">Resources</h2>
                <ul>
                  {content.resources.map((resource) => (
                    <ResourceRow key={resource.id} resource={resource}>
                      {/* A plain link: this address answers with a download, not a page. */}
                      <a href={`/resources/${resource.id}`} aria-label={`Download ${resource.file_name}`} className={buttonClass("secondary")}>Download</a>
                    </ResourceRow>
                  ))}
                </ul>
              </section>
            ) : null}
            {previous || next ? (
              <nav aria-label="Lessons" className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between">
                {previous ? <ButtonLink href={`${path}/lessons/${previous.id}`}>Previous: {previous.title}</ButtonLink> : null}
                {next ? <ButtonLink href={`${path}/lessons/${next.id}`} variant="primary" className="sm:ml-auto">Next: {next.title}</ButtonLink> : null}
              </nav>
            ) : null}
          </>
        ) : (
          <div className="card">
            <p className="mb-4 flex items-center gap-2 text-lesson"><Lock /> Enroll to open this lesson.</p>
            {viewer?.role === "instructor" ? (
              <p className="font-bold">Enroll with a learner account</p>
            ) : viewer ? (
              <EnrollButton courseId={course.id} returnTo={`${path}/lessons/${lesson.id}`} />
            ) : (
              <ButtonLink href={`/login?next=${encodeURIComponent(path)}`} variant="primary">Enroll in course</ButtonLink>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
