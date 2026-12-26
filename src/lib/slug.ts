export function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
}

export function withRandomSuffix(slug: string): string {
  return `${slug || "course"}-${crypto.randomUUID().slice(0, 6)}`;
}
