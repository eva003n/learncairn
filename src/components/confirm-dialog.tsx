"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "./button";

/** Mount it to open it. The native dialog handles Escape and keeps focus inside. */
export function ConfirmDialog({
  title, body, action, pendingLabel, pending, onConfirm, onClose,
}: {
  title: string;
  body: string;
  action: string;
  pendingLabel: string;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    dialog.current?.showModal();
    cancel.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      onCancel={(event) => {
        if (pending) event.preventDefault();
      }}
      onClose={onClose}
      className="fade-in m-auto w-[calc(100%-32px)] max-w-120 rounded-card bg-card p-6 text-foreground shadow-2xl"
    >
      <h2 id={`${id}-title`} className="text-h2">{title}</h2>
      <p id={`${id}-body`} className="mt-3">{body}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button ref={cancel} aria-disabled={pending} onClick={() => dialog.current?.close()}>Cancel</Button>
        <Button variant="destructive" pending={pending} pendingLabel={pendingLabel} onClick={onConfirm}>
          {action}
        </Button>
      </div>
    </dialog>
  );
}
