import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { ResetPasswordForm } from "@/features/auth/forms";
import { getViewer } from "@/features/auth/queries";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { expired } = await searchParams;
  // A valid reset link signs the person in before sending them here.
  const viewer = expired ? null : await getViewer();
  return (
    <div className="mx-auto max-w-100">
      {viewer ? (
        <>
          <h1 className="mb-6 text-h1">Choose a new password</h1>
          <ResetPasswordForm />
        </>
      ) : (
        <>
          <h1 className="text-h1">This link has expired</h1>
          <p className="mt-6 mb-6">Reset links work once and for a limited time. Ask for a new one to choose your password.</p>
          <ButtonLink href="/forgot-password" variant="primary">Get a new link</ButtonLink>
          <p className="mt-6"><Link href="/login" className="link">Back to log in</Link></p>
        </>
      )}
    </div>
  );
}
