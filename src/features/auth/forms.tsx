"use client";

import Link from "next/link";
import { Button } from "@/components/button";
import { FieldError, TextField } from "@/components/field";
import { Notice } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import { logIn, resetPassword, sendResetLink, signUp } from "./actions";

const withNext = (path: string, next?: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

export function LogInForm({ next }: { next?: string }) {
  const { state, pending, notice, formProps } = useFormAction(logIn);
  return (
    <>
      <Notice notice={notice} className="mb-6" />
      <form {...formProps} className="card flex flex-col gap-5">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <TextField label="Email" name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
        <div>
          <TextField label="Password" name="password" type="password" autoComplete="current-password" required error={state.fieldErrors?.password} />
          <p className="mt-2"><Link href="/forgot-password" className="link inline-flex min-h-6 items-center">Forgot your password?</Link></p>
        </div>
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Logging in…" className="mt-2 w-full">Log in</Button>
      </form>
      <p className="mt-6">New to Learncairn? <Link href={withNext("/signup", next)} className="link">Sign up</Link></p>
    </>
  );
}

const ROLES = [
  { value: "learner", title: "I want to learn", text: "Enroll in courses and follow them step by step." },
  { value: "instructor", title: "I want to teach", text: "Create and publish your own courses." },
];

export function SignUpForm({ next, role }: { next?: string; role: string }) {
  const { state, pending, notice, formProps } = useFormAction(signUp);
  if (state.status === "success") {
    return (
      <>
        <h1 className="text-h1" tabIndex={-1} ref={(node) => node?.focus()}>Check your email</h1>
        <p className="mt-6">If that email is new to Learncairn, we&apos;ve sent it a link to confirm your account.</p>
        <p className="mt-6">
          Already have an account? <Link href={withNext("/login", next)} className="link">Log in</Link> or{" "}
          <Link href="/forgot-password" className="link">reset your password</Link>.
        </p>
        <p className="mt-6">Can&apos;t find it? Check your spam folder, or wait a few minutes and sign up again.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-6 text-h1">Sign up</h1>
      <Notice notice={notice} className="mb-6" />
      <form {...formProps} className="card flex flex-col gap-5">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <fieldset aria-describedby="role-hint">
          <legend className="mb-2 font-bold">How will you use Learncairn?</legend>
          <div className="flex flex-col gap-3">
            {ROLES.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-3 rounded-control border border-input p-4 has-checked:border-primary has-checked:ring-2 has-checked:ring-primary has-checked:ring-inset"
              >
                <input type="radio" name="role" value={option.value} defaultChecked={role === option.value} className="size-5 shrink-0 accent-primary" />
                <span>
                  <span className="block font-bold">{option.title}</span>
                  <span className="block text-small text-muted">{option.text}</span>
                </span>
              </label>
            ))}
          </div>
          <p id="role-hint" className="mt-3 text-small text-muted">You can&apos;t change this later.</p>
          {state.fieldErrors?.role ? <FieldError>{state.fieldErrors.role}</FieldError> : null}
        </fieldset>
        <TextField label="Display name" name="displayName" autoComplete="name" required maxLength={80} error={state.fieldErrors?.displayName} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
        <TextField label="Password" name="password" type="password" autoComplete="new-password" required hint="8 to 72 characters." error={state.fieldErrors?.password} />
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Creating account…" className="w-full">Create account</Button>
      </form>
      <p className="mt-6">Already have an account? <Link href={withNext("/login", next)} className="link">Log in</Link></p>
    </>
  );
}

export function ForgotPasswordForm() {
  const { state, pending, notice, formProps } = useFormAction(sendResetLink);
  if (state.status === "success") {
    return (
      <>
        <h1 className="text-h1" tabIndex={-1} ref={(node) => node?.focus()}>Check your email</h1>
        <p className="mt-6">If an account uses that email, we&apos;ve sent it a link to choose a new password.</p>
        <p className="mt-6">Can&apos;t find it? Check your spam folder, or ask for another link.</p>
        {/* A full page load clears this form's state. */}
        <a href="/forgot-password" className="mt-6 inline-flex min-h-11 items-center rounded-control border border-input bg-card px-4 font-bold text-primary hover:border-primary">Send another link</a>
        <p className="mt-6"><Link href="/login" className="link">Back to log in</Link></p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-h1">Reset your password</h1>
      <p className="mt-6 mb-6">Enter the email you signed up with. We&apos;ll send you a link to choose a new password.</p>
      <Notice notice={notice} className="mb-6" />
      <form {...formProps} className="card flex flex-col gap-5">
        <TextField label="Email" name="email" type="email" autoComplete="email" required error={state.fieldErrors?.email} />
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Sending…" className="w-full">Send reset link</Button>
      </form>
      <p className="mt-6"><Link href="/login" className="link">Back to log in</Link></p>
    </>
  );
}

export function ResetPasswordForm() {
  const { state, pending, notice, formProps } = useFormAction(resetPassword);
  return (
    <>
      <Notice notice={notice} className="mb-6" />
      <form {...formProps} className="card flex flex-col gap-5">
        <TextField label="New password" name="password" type="password" autoComplete="new-password" required hint="8 to 72 characters." error={state.fieldErrors?.password} />
        <TextField label="Repeat new password" name="repeat" type="password" autoComplete="new-password" required error={state.fieldErrors?.repeat} />
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Saving…" className="w-full">Save new password</Button>
      </form>
    </>
  );
}
