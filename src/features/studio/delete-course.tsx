"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Notice, type NoticeContent } from "@/components/notice";
import { SAVE_FAILED } from "@/lib/form-state";
import { deleteCourse } from "./actions";

export function DeleteCourse({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeContent>(null);
  const [pending, startTransition] = useTransition();
  const button = useRef<HTMLButtonElement>(null);
  return (
    <section className="card mt-6" aria-labelledby="delete-course">
      <h2 id="delete-course" className="text-h2">Delete course</h2>
      <p className="mt-2 mb-4">You can delete a draft that nobody has enrolled in.</p>
      <Notice notice={notice} className="mb-4" />
      <Button ref={button} onClick={() => setOpen(true)}>Delete course</Button>
      {open ? (
        <ConfirmDialog
          title="Delete course?"
          body={`"${title}", its lessons and their files will be deleted. You can't undo this.`}
          action="Delete course"
          pendingLabel="Deleting…"
          pending={pending}
          onConfirm={() =>
            startTransition(async () => {
              // On success the action redirects to the studio.
              const result = await deleteCourse(id);
              setOpen(false);
              setNotice({ kind: "error", text: result.message ?? SAVE_FAILED });
            })
          }
          onClose={() => {
            setOpen(false);
            button.current?.focus();
          }}
        />
      ) : null}
    </section>
  );
}
