import { FileMusic, Download, Image } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { YouTubeEmbed } from "@/components/lessons/youtube-embed";

interface SectionCardProps {
  type: "notes" | "youtube" | "tab" | "goals";
  content: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  imageUrl?: string | null;
  order: number;
  lessonTitle?: string;
  /** Section ID used to build the proxied download URL (/api/files/[sectionId]) */
  sectionId?: string | null;
}

const SECTION_TYPE_LABELS: Record<string, string> = {
  notes: "Notes",
  youtube: "Video",
  tab: "Tab",
  goals: "Goals",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LessonSectionCard({
  type,
  content,
  fileUrl,
  fileName,
  fileSize,
  imageUrl,
  order,
  lessonTitle,
  sectionId,
}: SectionCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Badge variant="secondary">{SECTION_TYPE_LABELS[type] ?? type}</Badge>
      </CardHeader>
      <CardContent>
        {type === "notes" && (
          <div className="whitespace-pre-wrap text-foreground">{content}</div>
        )}

        {type === "youtube" && content && (
          <YouTubeEmbed
            videoId={content}
            title={lessonTitle}
            sectionNumber={order + 1}
          />
        )}

        {type === "tab" && (
          <>
            {imageUrl ? (
              <div className="rounded-md overflow-hidden border border-border">
                <img
                  src={imageUrl}
                  alt="Tab"
                  className="max-w-full h-auto"
                />
              </div>
            ) : fileUrl ? (
              <div className="flex items-center gap-3 rounded-md border border-border p-3">
                <FileMusic size={16} className="text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {fileName ?? "Guitar Pro file"}
                  </p>
                  {fileSize != null && (
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(fileSize)}
                    </p>
                  )}
                </div>
                <Button asChild variant="outline" size="sm">
                  <a
                    href={sectionId ? `/api/files/${sectionId}` : (fileUrl ?? "#")}
                    download={fileName ?? true}
                  >
                    <Download size={14} className="mr-1" />
                    Download
                  </a>
                </Button>
              </div>
            ) : content ? (
              <pre className="font-mono text-sm overflow-x-auto bg-muted p-4 rounded-md whitespace-pre">
                {content}
              </pre>
            ) : null}
          </>
        )}

        {type === "goals" && (
          <div className="whitespace-pre-wrap text-foreground">{content}</div>
        )}
      </CardContent>
    </Card>
  );
}
