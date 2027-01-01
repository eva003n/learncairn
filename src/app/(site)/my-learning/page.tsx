import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { requireRole } from "@/features/auth/queries";
import { getMyCourses } from "@/features/enrollment/queries";
import { BookmarkList } from "@/features/progress/bookmark-list";
import { courseProgress, NO_RECORDS } from "@/features/progress/progress";
import { getBookmarks, getRecords } from "@/features/progress/queries";
import { ProgressBar, Stones } from "@/features/progress/stones";
import { plural } from "@/lib/text";

export const metadata: Metadata = { title: "My Learning" };

export default async function MyLearningPage() {
  const viewer = await requireRole("learner", "/my-learning");
  const [enrolled, bookmarks] = await Promise.all([getMyCourses(viewer), getBookmarks()]);
  const records = (await getRecords(viewer, enrolled.map((course) => course.id))) ?? NO_RECORDS;
  const courses = enrolled.map((course) => ({ ...course, progress: courseProgress(course, records) }));
  return (
    <>
      <h1 className="text-h1">My Learning</h1>
      {courses.length === 0 ? (
        <>
          <p className="mt-6 mb-6 text-lesson">You haven&apos;t enrolled in any courses yet. Browse the catalog to find one.</p>
          <ButtonLink href="/courses" variant="primary">Browse courses</ButtonLink>
        </>
      ) : (
        <>
        <ul className="mt-6 flex flex-col gap-6">
          {courses.map(({ progress, ...course }) => {
            const action = progress.finished ? "Open course" : progress.started ? "Continue" : "Start";
            const status = progress.finished ? "You finished this course." : progress.started && progress.next ? `Next: ${progress.next.title}.` : "Not started.";
            return (
              <li key={course.id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
                <div className="w-22 shrink-0"><Stones done={progress.finishedModules} total={progress.moduleCount} /></div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-h3">{course.title}</h2>
                  <p className="mt-1">By {course.instructor}</p>
                  <p className="mt-2 flex max-w-110 items-center gap-3">
                    <ProgressBar percent={progress.percent} className="flex-1" />
                    <strong className="w-12 text-right">{progress.percent}%</strong>
                  </p>
                  <p className="mt-1 text-small text-muted">{progress.finishedModules} of {plural(progress.moduleCount, "module")} finished. {status}</p>
                </div>
                <ButtonLink href={progress.next?.href ?? `/courses/${course.slug}`} aria-label={`${action}: ${course.title}`} className="shrink-0">{action}</ButtonLink>
              </li>
            );
          })}
        </ul>
        <BookmarkList bookmarks={bookmarks} />
        </>
      )}
    </>
  );
}
