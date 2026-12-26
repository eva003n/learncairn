export type Video = { provider: "youtube" | "vimeo"; embedUrl: string };

const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"];
const VIMEO_HOSTS = ["vimeo.com", "www.vimeo.com", "player.vimeo.com"];

/**
 * Accepts only https YouTube and Vimeo links. The embed address is built from
 * the extracted ID, so nothing else in the link reaches the page.
 */
export function parseVideoUrl(value: string): Video | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.port) return null;
  const parts = url.pathname.split("/").filter(Boolean);

  if (url.hostname === "youtu.be" || YOUTUBE_HOSTS.includes(url.hostname)) {
    const id =
      url.hostname === "youtu.be"
        ? parts[0]
        : ["embed", "shorts", "live"].includes(parts[0])
          ? parts[1]
          : parts[0] === "watch"
            ? url.searchParams.get("v")
            : null;
    return id && /^[\w-]{11}$/.test(id)
      ? { provider: "youtube", embedUrl: `https://www.youtube-nocookie.com/embed/${id}` }
      : null;
  }

  if (VIMEO_HOSTS.includes(url.hostname)) {
    const index = parts.findIndex((part) => /^\d{1,12}$/.test(part));
    if (index === -1) return null;
    // Unlisted videos carry a hash, either as the next path part or as ?h=.
    const hash = url.searchParams.get("h") ?? parts[index + 1];
    const query = hash && /^[0-9a-f]{6,20}$/i.test(hash) ? `?h=${hash}` : "";
    return { provider: "vimeo", embedUrl: `https://player.vimeo.com/video/${parts[index]}${query}` };
  }
  return null;
}
