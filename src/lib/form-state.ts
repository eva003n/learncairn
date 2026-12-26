import type { z } from "zod";

export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const idle: FormState = { status: "idle" };
export const failure = (message: string): FormState => ({ status: "error", message });
export const success = (message?: string): FormState => ({ status: "success", message });

/** The first message for each field, for showing under it. */
export function invalid(error: z.ZodError, message?: string): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  return { status: "error", message, fieldErrors };
}

export const SAVE_FAILED = "Your changes weren't saved. Try again.";
export const NOT_FOUND = "We can't find that. It may have been deleted.";
