import { z } from "zod";
import { parseVideoUrl } from "@/lib/video";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const FILE_TYPES: Record<string, { mime: string; label: string }> = {
  pdf: { mime: "application/pdf", label: "PDF" },
  zip: { mime: "application/zip", label: "ZIP" },
  txt: { mime: "text/plain", label: "TXT" },
  csv: { mime: "text/csv", label: "CSV" },
  png: { mime: "image/png", label: "PNG" },
  jpg: { mime: "image/jpeg", label: "JPEG" },
  jpeg: { mime: "image/jpeg", label: "JPEG" },
};
export const FILE_ACCEPT = Object.keys(FILE_TYPES).map((extension) => `.${extension}`).join(",");
export const fileTypeLabel = (mime: string) =>
  Object.values(FILE_TYPES).find((type) => type.mime === mime)?.label ?? "File";

/**
 * The type comes from the extension, because browsers disagree about it: Windows
 * calls ZIP files "application/x-zip-compressed" and may call CSV an Excel file.
 */
export function mimeFromName(name: string) {
  const extension = /\.([a-z]+)$/i.exec(name)?.[1].toLowerCase() ?? "";
  return Object.hasOwn(FILE_TYPES, extension) ? FILE_TYPES[extension].mime : null;
}

export const lessonSchema = z.object({
  lessonId: z.uuid(),
  title: z.string().trim().min(1, "Enter a title.").max(120, "Use at most 120 characters."),
  videoUrl: z
    .string()
    .trim()
    .max(500, "Use a shorter link.")
    .refine((value) => value === "" || parseVideoUrl(value) !== null, "Use a link that starts with https and comes from YouTube or Vimeo."),
  body: z
    .string()
    // Browsers submit line breaks as two characters; the database limit counts one.
    .transform((value) => value.replace(/\r\n/g, "\n"))
    .pipe(z.string().max(100_000, "Use at most 100,000 characters.")),
});

const fileName = z
  .string()
  .trim()
  .min(1)
  .max(200, "Use a file name of at most 200 characters.")
  .refine((name) => mimeFromName(name) !== null, "Use a PDF, ZIP, TXT, CSV, PNG or JPEG file.");

export const uploadSchema = z.object({
  lessonId: z.uuid(),
  fileName,
  size: z
    .number()
    .int()
    .min(1, "This file is empty. Choose another file.")
    .max(MAX_FILE_BYTES, "This file is larger than 10 MB. Choose a smaller file."),
});

export const confirmUploadSchema = z
  .object({ lessonId: z.uuid(), fileName, path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}$/) })
  .refine((value) => value.path.startsWith(`${value.lessonId}/`));
