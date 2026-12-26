"use client";

import { Button } from "@/components/button";
import { SelectField, TextArea, TextField } from "@/components/field";
import { Notice } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import type { FormState } from "@/lib/form-state";
import { LEVELS } from "@/lib/text";
import { createCourse, updateCourse } from "./actions";

type Values = { title: string; summary: string; description: string; category_slug: string; level: string };
type Category = { slug: string; name: string };

export function CourseForm({ course, categories }: { course?: Values & { id: string }; categories: Category[] }) {
  const action: (state: FormState, data: FormData) => Promise<FormState> = course
    ? updateCourse.bind(null, course.id)
    : createCourse;
  const { state, pending, notice, formProps } = useFormAction(action);
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex flex-col gap-5">
      <Notice notice={notice} />
      <TextField label="Title" name="title" defaultValue={course?.title} required hint="3 to 120 characters." error={errors.title} />
      <TextArea label="Summary" name="summary" rows={2} defaultValue={course?.summary} required hint="Shown on the catalog card. Up to 300 characters." error={errors.summary} />
      <TextArea label="Description" name="description" rows={5} defaultValue={course?.description} hint={'Shown under "About this course". Up to 5,000 characters.'} error={errors.description} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Category" name="category_slug" defaultValue={course?.category_slug} error={errors.category_slug}>
          {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
        </SelectField>
        <SelectField label="Level" name="level" defaultValue={course?.level} error={errors.level}>
          {LEVELS.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
        </SelectField>
      </div>
      {course ? (
        <Button type="submit" pending={pending} pendingLabel="Saving…" className="self-end">Save details</Button>
      ) : (
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Creating…" className="self-start">Create draft</Button>
      )}
    </form>
  );
}
