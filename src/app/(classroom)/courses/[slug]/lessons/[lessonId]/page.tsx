import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/badge";
import { Markdown } from "@/components/markdown";
import { buttonClass } from "@/components/styles";
import { getViewer } from "@/features/auth/queries";
import { getCourse } from "@/features/catalog/queries";
import { CourseContents } from "@/features/classroom/contents";
import { BookmarkButton, LessonFooter } from "@/features/classroom/lesson-controls";
import { NotesPanel } from "@/features/classroom/notes-panel";
import { getStudy } from "@/features/classroom/queries";
import { ClassroomShell } from "@/features/classroom/shell";
import { Locked } from "@/features/enrollment/locked";
import { getLesson } from "@/features/lessons/queries";
import { ResourceRow } from "@/features/lessons/resource-row";
import { LessonVideo } from "@/features/lessons/video";
import { courseProgress, NO_RECORDS } from "@/features/progress/progress";
import { getRecords } from "@/features/progress/queries";
import { TutorPanel } from "@/features/tutor/tutor-panel";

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

  const { content } = lesson;
  // Learners with access get progress, notes and the tutor. The owner previews without them.
  const [records, study] = content && viewer?.role === "learner"
    ? await Promise.all([getRecords(viewer, [course.id]), getStudy(lesson.id)])
    : [null, null];
  const progress = courseProgress(course, records ?? NO_RECORDS);
  const tracked = study !== null;
  const path = `/courses/${course.slug}`;
  const index = progress.steps.findIndex((step) => step.id === lesson.id);
  const step = progress.steps[index];
  const [module_, number] = step ? step.number.split(".") : [];

  return (
    <ClassroomShell
      key={lesson.id}
      courseTitle={course.title}
      courseHref={path}
      percent={tracked ? progress.percent : null}
      contents={<CourseContents progress={progress} currentId={lesson.id} tracked={tracked} />}
      tutor={study && content ? (
        <TutorPanel lessonId={lesson.id} lessonTitle={lesson.title} hasText={content.body.trim() !== ""} messages={study.messages} cards={study.cards} />
      ) : undefined}
      notes={study ? <NotesPanel lessonId={lesson.id} lessonTitle={lesson.title} initial={study.note} /> : undefined}
      footer={content ? (
        <LessonFooter
          lessonId={lesson.id} done={step?.done ?? false} tracked={tracked} courseHref={path}
          previous={index > 0 ? progress.steps[index - 1] : undefined}
          next={index >= 0 ? progress.steps[index + 1] : undefined}
        />
      ) : undefined}
    >
      <div className="mb-6 flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          {step ? <p className="text-small text-muted">Module {module_}, lesson {number}</p> : null}
          <h1 className="text-h1">{lesson.title}</h1>
          {lesson.isVisible && course.isPublished ? null : (
            <p className="mt-3 flex flex-wrap items-center gap-3 text-small text-muted">
              <Badge status="Draft" /> Only you can see this draft.
            </p>
          )}
        </div>
        {study ? <BookmarkButton lessonId={lesson.id} saved={study.bookmarked} /> : null}
      </div>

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
        </>
      ) : (
        <Locked what="lesson" viewer={viewer} courseId={course.id} coursePath={path} returnTo={`${path}/lessons/${lesson.id}`} />
      )}
    </ClassroomShell>
  );
}
