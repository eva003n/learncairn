"use client";

import { useRef, useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/badge";
import { Alert } from "@/components/icons";
import { Notice, type NoticeContent } from "@/components/notice";
import { failure, SAVE_FAILED } from "@/lib/form-state";
import { plural } from "@/lib/text";
import { setPublished } from "./actions";

export function CourseHeading({
  course, canPublish,
}: {
  course: { id: string; slug: string; title: string; is_published: boolean; enrollment_count: number };
  canPublish: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<NoticeContent>(null);
  const button = useRef<HTMLButtonElement>(null);
  const published = course.is_published;
  const blocked = !published && !canPublish;

  const change = () =>
    startTransition(async () => {
      const result = await setPublished({ kind: "course", id: course.id, published: !published })
        .catch(() => failure(SAVE_FAILED));
      setConfirming(false);
      setNotice({
        kind: result.status === "success" ? "success" : "error",
        text: result.status === "success"
          ? published ? "Course unpublished. Only you can see it." : "Course published."
          : result.message ?? SAVE_FAILED,
      });
    });

  return (
    <div className="mt-6 mb-6 flex flex-col gap-4">
      <Notice notice={notice} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-h1">{course.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-small text-muted">
            <Badge status={published ? "Published" : "Draft"} />
            {published ? null : "Only you can see this draft."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <ButtonLink href={`/courses/${course.slug}`}>View course</ButtonLink>
          <Button
            ref={button}
            variant={published ? "secondary" : "primary"}
            pending={pending}
            pendingLabel={published ? "Unpublishing…" : "Publishing…"}
            aria-disabled={blocked}
            aria-describedby={blocked ? "publish-blocked" : undefined}
            onClick={() => (published && course.enrollment_count > 0 ? setConfirming(true) : change())}
          >
            {published ? "Unpublish" : "Publish"}
          </Button>
        </div>
      </div>
      {blocked ? (
        <p id="publish-blocked" className="flex gap-2">
          <Alert className="mt-0.5 size-5" />
          You can publish this course once it has a published lesson in a published module.
        </p>
      ) : null}
      {confirming ? (
        <ConfirmDialog
          title="Unpublish course?"
          body={`${plural(course.enrollment_count, "learner")} will lose access until you publish this course again.`}
          action="Unpublish course"
          pendingLabel="Unpublishing…"
          pending={pending}
          onConfirm={change}
          onClose={() => {
            setConfirming(false);
            button.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}
