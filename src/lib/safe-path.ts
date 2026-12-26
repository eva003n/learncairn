/** Returns a path on this site, or the fallback. Stops links from sending people elsewhere after login. */
export function safePath(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, "http://site.invalid");
    if (url.origin !== "http://site.invalid") return fallback;
    const path = url.pathname + url.search + url.hash;
    // Normalising "/.//example.com" can produce a path that browsers read as another host.
    return path.startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}
