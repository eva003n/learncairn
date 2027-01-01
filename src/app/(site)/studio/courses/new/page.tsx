import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/features/auth/queries";
import { getCategories } from "@/features/catalog/queries";
import { CourseForm } from "@/features/studio/course-form";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  await requireRole("instructor", "/studio/courses/new");
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-180">
      <p><Link href="/studio" className="link inline-flex min-h-11 items-center">Back to Studio</Link></p>
      <h1 className="mt-6 text-h1">New course</h1>
      <p className="mt-2 mb-6">Only you can see this draft until you publish it.</p>
      <div className="card"><CourseForm categories={categories} /></div>
    </div>
  );
}
