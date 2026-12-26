import { z } from "zod";

const single = (value: unknown) => (Array.isArray(value) ? value[0] : value);

/** Search parameters come from the URL, so anything unusable means "no filter". */
export const catalogSchema = z.object({
  q: z.preprocess(single, z.string().trim().max(200)).catch(""),
  category: z.preprocess(single, z.string().regex(/^[a-z0-9-]{1,50}$/)).catch(""),
  level: z.preprocess(single, z.enum(["", "beginner", "intermediate", "advanced"])).catch(""),
});

export type CatalogFilters = z.infer<typeof catalogSchema>;
