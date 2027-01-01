import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth/forms";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { next, role } = await searchParams;
  return (
    <div className="mx-auto max-w-100">
      <SignUpForm next={safePath(next, "") || undefined} role={role === "instructor" ? "instructor" : "learner"} />
    </div>
  );
}
