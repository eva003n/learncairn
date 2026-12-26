"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FieldError } from "@/components/field";
import { Notice, type NoticeContent } from "@/components/notice";
import { failure } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/client";
import { confirmUpload, removeResource, requestUpload } from "./actions";
import { ResourceRow, type Resource } from "./resource-row";
import { FILE_ACCEPT, mimeFromName, uploadSchema } from "./schemas";

const UPLOAD_FAILED = "The upload didn't finish. Check your connection and try again.";

/** Sends the file straight to Storage. Returns an error message, or null when it worked. */
async function upload(lessonId: string, file: File): Promise<string | null> {
  const details = { lessonId, fileName: file.name, size: file.size };
  const checked = uploadSchema.safeParse(details);
  if (!checked.success) return checked.error.issues[0].message;
  try {
    const ticket = await requestUpload(details);
    if (!ticket.ok) return ticket.message;
    // Storage reads the type from the file itself, so replace whatever the browser guessed.
    const type = mimeFromName(file.name) ?? file.type;
    const { error } = await createClient()
      .storage.from("lesson-resources")
      .uploadToSignedUrl(ticket.path, ticket.token, new File([file], file.name, { type }), { contentType: type });
    if (error) return UPLOAD_FAILED;
    const result = await confirmUpload({ lessonId, fileName: file.name, path: ticket.path });
    return result.status === "success" ? null : (result.message ?? UPLOAD_FAILED);
  } catch {
    return UPLOAD_FAILED;
  }
}

export function ResourceManager({ lessonId, resources }: { lessonId: string; resources: Resource[] }) {
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [uploading, startUpload] = useTransition();
  const [removing, startRemove] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<NoticeContent>(null);
  const [selected, setSelected] = useState<Resource | null>(null);

  function addFiles(files: File[]) {
    if (files.length === 0 || uploading) return;
    setErrors([]);
    setNotice(null);
    startUpload(async () => {
      let added = 0;
      for (const file of files) {
        const message = await upload(lessonId, file);
        if (message) setErrors((current) => [...current, `${file.name}: ${message}`]);
        else added += 1;
      }
      if (added > 0) setNotice({ kind: "success", text: added === 1 ? "File added." : `${added} files added.` });
    });
  }

  return (
    <section className="card mt-6" aria-labelledby="resources">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="resources" ref={heading} tabIndex={-1} className="text-h2">Resources</h2>
        <Button pending={uploading} pendingLabel="Uploading…" aria-describedby="resources-hint" onClick={() => input.current?.click()}>
          Add file
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept={FILE_ACCEPT}
        hidden
        aria-label="Choose files"
        onChange={(event) => {
          addFiles([...(event.target.files ?? [])]);
          // Lets the same file be chosen again after an error.
          event.target.value = "";
        }}
      />
      <p id="resources-hint" className="mt-3 mb-4 text-small text-muted">PDF, ZIP, TXT, CSV, PNG or JPEG, up to 10 MB each.</p>
      <Notice notice={notice} className="mb-4" />
      <div role="alert" className="flex flex-col gap-2 not-empty:mb-4">
        {errors.map((error) => <FieldError key={error}>{error}</FieldError>)}
      </div>
      <ul>
        {resources.map((resource) => (
          <ResourceRow key={resource.id} resource={resource}>
            <Button id={`remove-${resource.id}`} aria-label={`Remove ${resource.file_name}`} onClick={() => setSelected(resource)}>Remove</Button>
          </ResourceRow>
        ))}
      </ul>
      {selected ? (
        <ConfirmDialog
          title="Remove file?"
          body={`"${selected.file_name}" will be deleted. You can't undo this.`}
          action="Remove file"
          pendingLabel="Removing…"
          pending={removing}
          onConfirm={() =>
            startRemove(async () => {
              const result = await removeResource(selected.id).catch(() => failure("The file wasn't removed. Try again."));
              setSelected(null);
              setNotice({ kind: result.status === "success" ? "success" : "error", text: result.message ?? "" });
              requestAnimationFrame(() => heading.current?.focus());
            })
          }
          onClose={() => {
            const id = `remove-${selected.id}`;
            setSelected(null);
            requestAnimationFrame(() => document.getElementById(id)?.focus());
          }}
        />
      ) : null}
    </section>
  );
}
