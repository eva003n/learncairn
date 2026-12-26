import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/button";
import { CourseGrid } from "@/components/course-card";
import { SelectField, TextField } from "@/components/field";
import { getCategories, getCourses } from "@/features/catalog/queries";
import { catalogSchema } from "@/features/catalog/schemas";
import { LEVELS, plural } from "@/lib/text";

export const metadata: Metadata = { title: "Courses" };

export default async function CatalogPage({ searchParams }: PageProps<"/courses">) {
  const filters = catalogSchema.parse(await searchParams);
  const [categories, courses] = await Promise.all([getCategories(), getCourses(filters)]);
  const filtered = Boolean(filters.q || filters.category || filters.level);
  return (
    <>
      <h1 className="text-h1">Courses</h1>
      {/* The key refills the fields when the address changes, such as after "Clear filters". */}
      <Form key={JSON.stringify(filters)} action="/courses" role="search" className="mt-6 flex flex-col gap-4">
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1"><TextField label="Search courses" name="q" type="search" defaultValue={filters.q} maxLength={200} /></div>
          <Button type="submit" variant="primary">Search</Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-[200px_200px_auto] sm:items-end sm:justify-start">
          <SelectField label="Category" name="category" defaultValue={filters.category}>
            <option value="">All</option>
            {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
          </SelectField>
          <SelectField label="Level" name="level" defaultValue={filters.level}>
            <option value="">All</option>
            {LEVELS.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
          </SelectField>
          <Link href="/courses" className="link flex min-h-11 items-center justify-self-start font-bold sm:ml-4">Clear filters</Link>
        </div>
      </Form>
      <p role="status" className="mt-6 mb-6">{plural(courses.length, "course")}</p>
      {courses.length > 0 ? (
        <CourseGrid courses={courses} heading="h2" />
      ) : (
        <p className="py-6 text-lesson">
          {filtered ? "No courses match your search. Try fewer words or clear the filters." : "There are no published courses yet."}
        </p>
      )}
    </>
  );
}
