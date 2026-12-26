"use client";

import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import { enroll } from "./actions";

export function EnrollButton({ courseId, returnTo, className }: { courseId: string; returnTo: string; className?: string }) {
  const { pending, notice, formProps } = useFormAction(enroll);
  return (
    <form {...formProps}>
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <Button type="submit" variant="primary" pending={pending} pendingLabel="Enrolling…" className={className}>
        Enroll in course
      </Button>
      <Notice notice={notice} className="mt-3" />
    </form>
  );
}
