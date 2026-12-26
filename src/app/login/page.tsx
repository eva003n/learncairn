import type { Metadata } from "next";
import { Notice } from "@/components/notice";
import { LogInForm } from "@/features/auth/forms";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Log in" };

export default async function LogInPage({ searchParams }: PageProps<"/login">) {
  const { next, reset, link } = await searchParams;
  return (
    <div className="mx-auto max-w-100">
      <h1 className="mb-6 text-h1">Log in</h1>
      {reset ? <Notice className="mb-6" notice={{ kind: "success", text: "Your password is changed. Log in with your new password." }} /> : null}
      {link ? <Notice className="mb-6" notice={{ kind: "error", text: "That link didn't log you in. It may have expired, or been opened in a different browser. Try logging in below. If that doesn't work, sign up again to get a new link." }} /> : null}
      <LogInForm next={safePath(next, "") || undefined} />
    </div>
  );
}
