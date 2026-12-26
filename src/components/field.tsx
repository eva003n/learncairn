import type { ComponentProps, ReactNode } from "react";
import { Alert } from "./icons";

type Shared = { label: string; name: string; hint?: ReactNode; error?: string };

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex gap-2 text-small text-destructive">
      <Alert />
      <span>{children}</span>
    </p>
  );
}

function Field({
  id, label, hint, error, children,
}: Omit<Shared, "name"> & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="self-start font-bold">{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} className="text-small text-muted">{hint}</p> : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
}

function describe(id: string, hint: ReactNode, error?: string) {
  const ids = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return { id, "aria-describedby": ids || undefined, "aria-invalid": error ? true : undefined };
}

export function TextField({ label, hint, error, className = "", ...props }: Shared & ComponentProps<"input">) {
  const id = props.id ?? props.name;
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <input type="text" {...props} {...describe(id, hint, error)} className={`control ${className}`} />
    </Field>
  );
}

export function TextArea({ label, hint, error, className = "", ...props }: Shared & ComponentProps<"textarea">) {
  const id = props.id ?? props.name;
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <textarea {...props} {...describe(id, hint, error)} className={`control resize-y ${className}`} />
    </Field>
  );
}

export function SelectField({ label, hint, error, children, ...props }: Shared & ComponentProps<"select">) {
  const id = props.id ?? props.name;
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <select {...props} {...describe(id, hint, error)} className="control">{children}</select>
    </Field>
  );
}
