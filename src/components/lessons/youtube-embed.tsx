interface YouTubeEmbedProps {
  videoId: string;
  title?: string;
  sectionNumber?: number;
}

export function YouTubeEmbed({ videoId, title, sectionNumber }: YouTubeEmbedProps) {
  const iframeTitle =
    title && sectionNumber != null
      ? `${title} - video section ${sectionNumber}`
      : title ?? "YouTube video";

  return (
    <div className="aspect-video w-full rounded-md overflow-hidden">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}`}
        title={iframeTitle}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="w-full h-full"
      />
    </div>
  );
}
