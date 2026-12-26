import { parseVideoUrl } from "@/lib/video";

export function LessonVideo({ url, title }: { url: string; title: string }) {
  const video = parseVideoUrl(url);
  if (!video) return null;
  return (
    <iframe
      src={video.embedUrl}
      title={`Video: ${title}`}
      allow="fullscreen; picture-in-picture; encrypted-media"
      allowFullScreen
      loading="lazy"
      className="mb-6 aspect-video w-full rounded-card bg-foreground"
    />
  );
}
