import { z } from "zod";
import { displayName } from "@/features/auth/schemas";

export const courseSchema = z.object({
  title: z.string().trim().min(3, "Enter a title of at least 3 characters.").max(120, "Use at most 120 characters."),
  summary: z.string().trim().min(1, "Enter a short summary.").max(300, "Use at most 300 characters."),
  description: z
    .string()
    // Browsers submit line breaks as two characters; the database limit counts one.
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(z.string().max(5000, "Use at most 5,000 characters.")),
  category_slug: z.string().regex(/^[a-z0-9-]{1,50}$/, "Choose a category."),
  level: z.enum(["beginner", "intermediate", "advanced"], "Choose a level."),
});

export const profileSchema = z.object({
  displayName,
  headline: z.string().trim().max(120, "Use at most 120 characters."),
  bio: z
    .string()
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(z.string().max(2000, "Use at most 2,000 characters.")),
});

const itemTitle = z.string().trim().min(1, "Enter a title.").max(120, "Use at most 120 characters.");
const kind = z.enum(["module", "lesson"]);

export const addItemSchema = z.object({ kind, parentId: z.uuid(), title: itemTitle });
export const renameModuleSchema = z.object({ id: z.uuid(), title: itemTitle });
export const publishSchema = z.object({
  kind: z.enum(["course", "module", "lesson"]),
  id: z.uuid(),
  published: z.boolean(),
});
export const deleteItemSchema = z.object({ kind, id: z.uuid() });
export const reorderSchema = z.object({ kind, parentId: z.uuid(), ids: z.array(z.uuid()).min(1).max(1000) });
