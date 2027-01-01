import { ButtonLink } from "@/components/button";
import { Lock } from "@/components/icons";
import type { Viewer } from "@/features/auth/queries";
import { EnrollButton } from "./enroll-button";

/** Shown in place of a lesson or quiz. The locked content itself never reaches the browser. */
export function Locked({ what, viewer, courseId, coursePath, returnTo }: {
  what: "lesson" | "quiz";
  viewer: Viewer | null;
  courseId: string;
  coursePath: string;
  returnTo: string;
}) {
  return (
    <div className="card">
      <p className="mb-4 flex items-center gap-2 text-lesson"><Lock /> Enroll to open this {what}.</p>
      {viewer?.role === "instructor" ? (
        <p className="font-bold">Enroll with a learner account</p>
      ) : viewer ? (
        <EnrollButton courseId={courseId} returnTo={returnTo} />
      ) : (
        <ButtonLink href={`/login?next=${encodeURIComponent(coursePath)}`} variant="primary">Enroll in course</ButtonLink>
      )}
    </div>
  );
}
