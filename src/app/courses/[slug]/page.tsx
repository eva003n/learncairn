import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/badge";
import { ButtonLink } from "@/components/button";
import { Lock } from "@/components/icons";
import { Trail, TrailStep } from "@/components/trail";
import { getViewer } from "@/features/auth/queries";
import { getCourse } from "@/features/catalog/queries";
import { EnrollButton } from "@/features/enrollment/enroll-button";
import { isEnrolled } from "@/features/enrollment/queries";
import { levelLabel, plural } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = await getCourse((await params).slug);
  return course ? { title: course.title, description: course.summary } : {};
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const [course, viewer] = await Promise.all([getCourse(slug), getViewer()]);
  if (!course) notFound();
  const isOwner = viewer?.id === course.instructorId;
  const enrolled = await isEnrolled(viewer, course.id);
  const path = `/courses/${course.slug}`;
  const firstLesson = course.modules.flatMap((module) => module.lessons)[0];

  return (
    <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_auto_1fr]">
      <div>
        <p className="text-small text-muted">{course.category} / {levelLabel(course.level)}</p>
        <h1 className="mt-2 text-h1">{course.title}</h1>
        <p className="mt-3 text-lesson">{course.summary}</p>
        {course.isPublished ? null : (
          <p className="mt-4 flex flex-wrap items-center gap-3 text-small text-muted">
            <Badge status="Draft" /> Only you can see this draft.
          </p>
        )}
      </div>

      <aside aria-label="Enrollment" className="card mt-8 lg:mt-0">
        {isOwner ? (
          <ButtonLink href={`/studio/courses/${course.id}`} variant="primary" className="w-full">Edit course</ButtonLink>
        ) : enrolled ? (
          <>
            <Badge status="Enrolled" />
            {firstLesson ? (
              <ButtonLink href={`${path}/lessons/${firstLesson.id}`} variant="primary" className="mt-4 w-full">Go to first lesson</ButtonLink>
            ) : null}
          </>
        ) : viewer?.role === "instructor" ? (
          <p className="font-bold">Enroll with a learner account</p>
        ) : viewer ? (
          <EnrollButton courseId={course.id} returnTo={path} className="w-full" />
        ) : (
          <ButtonLink href={`/login?next=${encodeURIComponent(path)}`} variant="primary" className="w-full">Enroll in course</ButtonLink>
        )}
        <div className="mt-4 flex flex-col gap-1">
          <p>Free</p>
          <p>{course.enrollmentCount.toLocaleString("en")} enrolled</p>
          <p>{plural(course.moduleCount, "module")}, {plural(course.lessonCount, "lesson")}</p>
        </div>
      </aside>

      <section className="mt-8" aria-labelledby="syllabus">
        <h2 id="syllabus" className="mb-4 text-h2">Syllabus</h2>
        <div className="card">
          {course.modules.length === 0 ? (
            <p>No modules are published yet.</p>
          ) : (
            <Trail>
              {course.modules.map((module, index) => (
                <TrailStep key={module.id} number={index + 1}>
                  <div className="pb-6 pl-14 group-last:pb-0">
                    <h3 className="py-2 text-h3">{module.title}</h3>
                    <ol>
                      {module.lessons.map((lesson, lessonIndex) => (
                        <li key={lesson.id} className="flex items-center gap-4 border-t border-border py-2.5">
                          <span className="w-6 shrink-0 text-muted">{index + 1}.{lessonIndex + 1}</span>
                          <Link href={`${path}/lessons/${lesson.id}`} className="link min-w-0">{lesson.title}</Link>
                          {enrolled || isOwner ? null : (
                            <span className="ml-auto flex shrink-0 items-center gap-1 text-small text-muted"><Lock className="size-4" /> Locked</span>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                </TrailStep>
              ))}
            </Trail>
          )}
        </div>
      </section>

      <section aria-labelledby="instructor" className="card order-last mt-12 self-start lg:order-none lg:row-span-2 lg:mt-8">
        <h2 id="instructor" className="text-h2">Instructor</h2>
        <p className="mt-2 font-bold">{course.instructor}</p>
        {course.headline ? <p className="mt-2">{course.headline}</p> : null}
        {course.bio ? <p className="mt-2 whitespace-pre-line text-muted">{course.bio}</p> : null}
      </section>

      {course.description ? (
        <section className="mt-12" aria-labelledby="about">
          <h2 id="about" className="text-h2">About this course</h2>
          <div className="mt-2 flex max-w-[70ch] flex-col gap-3">
            {course.description.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">{paragraph}</p>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
