"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { idle, type FormState } from "@/lib/form-state";

/**
 * Submits a form to a Server Action without React's automatic reset, so people
 * keep what they typed after an error. Still works before JavaScript loads.
 */
export function useFormAction(action: (state: FormState, data: FormData) => Promise<FormState>) {
  const [state, dispatch, pending] = useActionState(action, idle);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.fieldErrors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  return {
    state,
    pending,
    notice: state.message && state.status !== "idle" && !pending
      ? { kind: state.status, text: state.message }
      : null,
    formProps: {
      ref: form,
      action: dispatch,
      noValidate: true,
      onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      },
    },
  };
}
