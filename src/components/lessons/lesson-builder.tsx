"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  Plus,
  X,
  FileText,
  Video,
  FileMusic,
  Target,
  Music,
  Loader2,
  Image,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { UploadDropzone, UploadButton } from "@/lib/uploadthing";
import {
  createLessonSchema,
  type CreateLessonInput,
  extractYouTubeVideoId,
} from "@/lib/validations/lesson";
import {
  createLessonAction,
  updateLessonAction,
} from "@/app/dashboard/lessons/actions";
import { ChordPicker } from "@/components/chord-diagrams/chord-picker";

type SectionType = "notes" | "youtube" | "tab" | "goals" | "chords";

interface SectionDraft {
  id: string;
  type: SectionType;
  content: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  imageUrl?: string;
  tabFormat: "text" | "file" | "image";
  youtubeError?: string;
  uploadError?: string;
  imageInputMode?: "upload" | "url";
}

const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  notes: "Notes",
  youtube: "YouTube Video",
  tab: "Tab",
  goals: "Practice Goals",
  chords: "Chord Diagrams",
};

const titleSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title must be 200 characters or less"),
});
type TitleInput = z.infer<typeof titleSchema>;

interface LessonBuilderProps {
  mode?: "create" | "edit";
  initialTitle?: string;
  initialSections?: SectionDraft[];
  lessonId?: string;
}

export function LessonBuilder({
  mode = "create",
  initialTitle,
  initialSections,
  lessonId,
}: LessonBuilderProps) {
  const router = useRouter();
  const [sections, setSections] = useState<SectionDraft[]>(
    initialSections ?? []
  );
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    watch,
    formState: { errors },
  } = useForm<TitleInput>({
    resolver: zodResolver(titleSchema),
    mode: "onBlur",
    defaultValues: { title: initialTitle ?? "" },
  });

  const title = watch("title") ?? "";
  const canSave = title.trim().length > 0 && sections.length > 0 && !isSubmitting;

  function addSection(type: SectionType) {
    setSections((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        type,
        content: "",
        tabFormat: "text",
      },
    ]);
    setShowTypePicker(false);
  }

  function removeSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
  }

  function updateSection(id: string, updates: Partial<SectionDraft>) {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  }

  function handleYoutubeBlur(id: string, value: string) {
    if (!value.trim()) {
      updateSection(id, { youtubeError: undefined });
      return;
    }
    const videoId = extractYouTubeVideoId(value);
    if (!videoId) {
      updateSection(id, {
        youtubeError:
          "Paste a valid YouTube URL (youtu.be/... or youtube.com/watch?v=...)",
        content: "",
      });
    } else {
      updateSection(id, { youtubeError: undefined, content: videoId });
    }
  }

  async function handleSave() {
    setServerError(null);
    setIsSubmitting(true);

    const data: CreateLessonInput = {
      title: title.trim(),
      sections: sections.map((s) => {
        if (s.type === "notes") return { type: "notes", content: s.content };
        if (s.type === "youtube")
          return { type: "youtube", content: s.content };
        if (s.type === "goals") return { type: "goals", content: s.content };
        if (s.type === "chords") return { type: "chords" as const, content: s.content };
        // tab
        return {
          type: "tab",
          content: s.tabFormat === "text" ? s.content : undefined,
          fileUrl: s.tabFormat === "file" ? s.fileUrl : undefined,
          fileName: s.tabFormat === "file" ? s.fileName : undefined,
          fileSize: s.tabFormat === "file" ? s.fileSize : undefined,
          imageUrl: s.tabFormat === "image" ? s.imageUrl : undefined,
        };
      }),
    };

    let result: { error: string } | { success: true; id?: string };
    if (mode === "edit" && lessonId) {
      result = await updateLessonAction(lessonId, data);
    } else {
      result = await createLessonAction(data);
    }
    setIsSubmitting(false);

    if ("error" in result) {
      setServerError(result.error);
      return;
    }

    if (mode === "edit" && lessonId) {
      router.push(`/dashboard/lessons/${lessonId}`);
    } else if ("id" in result && result.id) {
      router.push(`/dashboard/lessons/${result.id}`);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lesson-title" className="sr-only">
          Lesson title
        </Label>
        <Input
          id="lesson-title"
          placeholder="Lesson title"
          aria-label="Lesson title"
          {...register("title")}
        />
        {errors.title && (
          <p className="text-xs text-destructive">{errors.title.message}</p>
        )}
      </div>

      <Separator />

      {/* Section list */}
      <div className="flex flex-col gap-4">
        {sections.map((section) => (
          <Card key={section.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Badge variant="secondary">
                  {SECTION_TYPE_LABELS[section.type]}
                </Badge>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:text-destructive hover:bg-destructive/10"
                  aria-label="Remove section"
                  onClick={() => removeSection(section.id)}
                >
                  <X size={14} />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {section.type === "notes" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`notes-${section.id}`}>Notes</Label>
                  <Textarea
                    id={`notes-${section.id}`}
                    aria-label="Notes content"
                    placeholder="Write notes or instructions for this lesson..."
                    rows={4}
                    value={section.content}
                    onChange={(e) =>
                      updateSection(section.id, { content: e.target.value })
                    }
                  />
                </div>
              )}

              {section.type === "youtube" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`youtube-${section.id}`}>YouTube URL</Label>
                  <Input
                    id={`youtube-${section.id}`}
                    type="url"
                    aria-label="YouTube video URL"
                    placeholder="https://youtu.be/... or https://youtube.com/watch?v=..."
                    defaultValue=""
                    onBlur={(e) =>
                      handleYoutubeBlur(section.id, e.target.value)
                    }
                    onChange={(e) => {
                      // Clear error and content on change so user can correct
                      const videoId = extractYouTubeVideoId(e.target.value);
                      if (videoId) {
                        updateSection(section.id, {
                          content: videoId,
                          youtubeError: undefined,
                        });
                      } else {
                        updateSection(section.id, {
                          content: "",
                          youtubeError: undefined,
                        });
                      }
                    }}
                  />
                  {section.youtubeError && (
                    <p className="text-xs text-destructive">
                      {section.youtubeError}
                    </p>
                  )}
                  {section.content && !section.youtubeError && (
                    <div className="mt-2 aspect-video w-full overflow-hidden rounded-md bg-muted">
                      <img
                        src={`https://img.youtube.com/vi/${section.content}/hqdefault.jpg`}
                        alt="YouTube video preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              {section.type === "tab" && (
                <div className="flex flex-col gap-3">
                  <RadioGroup
                    value={section.tabFormat}
                    onValueChange={(value) =>
                      updateSection(section.id, {
                        tabFormat: value as "text" | "file" | "image",
                        content: "",
                        fileUrl: undefined,
                        fileName: undefined,
                        fileSize: undefined,
                        imageUrl: undefined,
                        imageInputMode: "upload",
                      })
                    }
                    className="flex flex-wrap gap-4"
                  >
                    <label
                      htmlFor={`tab-text-${section.id}`}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <RadioGroupItem
                        value="text"
                        id={`tab-text-${section.id}`}
                      />
                      <span className="text-sm">Plain text (ASCII tab)</span>
                    </label>
                    <label
                      htmlFor={`tab-file-${section.id}`}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <RadioGroupItem
                        value="file"
                        id={`tab-file-${section.id}`}
                      />
                      <span className="text-sm">
                        Guitar Pro file (.gp, .gpx)
                      </span>
                    </label>
                    <label
                      htmlFor={`tab-image-${section.id}`}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <RadioGroupItem
                        value="image"
                        id={`tab-image-${section.id}`}
                      />
                      <span className="text-sm">Image</span>
                    </label>
                  </RadioGroup>

                  {section.tabFormat === "text" && (
                    <Textarea
                      aria-label="Tab notation"
                      placeholder={"e|---0---2---3---\nB|---1---3---3---\n..."}
                      rows={6}
                      className="font-mono text-sm"
                      value={section.content}
                      onChange={(e) =>
                        updateSection(section.id, { content: e.target.value })
                      }
                    />
                  )}

                  {section.tabFormat === "file" && (
                    <div>
                      {section.fileUrl ? (
                        <div className="flex items-center gap-2 rounded-md border border-border p-3">
                          <FileMusic size={16} className="text-muted-foreground shrink-0" />
                          <span className="text-sm text-foreground flex-1 truncate">
                            {section.fileName}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() =>
                              updateSection(section.id, {
                                fileUrl: undefined,
                                fileName: undefined,
                                fileSize: undefined,
                              })
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <UploadDropzone
                          endpoint="guitarProUploader"
                          aria-label="Guitar Pro file upload"
                          onClientUploadComplete={(res) => {
                            const file = res[0];
                            if (file) {
                              updateSection(section.id, {
                                fileUrl: file.ufsUrl,
                                fileName: file.name,
                                fileSize: file.size,
                              });
                            }
                          }}
                          onUploadError={(error) => {
                            updateSection(section.id, {
                              uploadError: error.message,
                            });
                          }}
                        />
                      )}
                      {section.uploadError && (
                        <p className="text-xs text-destructive mt-1">
                          Upload failed: {section.uploadError}
                        </p>
                      )}
                    </div>
                  )}

                  {section.tabFormat === "image" && (
                    <div className="flex flex-col gap-3">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={section.imageInputMode !== "url" ? "secondary" : "outline"}
                          size="sm"
                          onClick={() =>
                            updateSection(section.id, { imageInputMode: "upload", imageUrl: undefined })
                          }
                        >
                          Upload image
                        </Button>
                        <Button
                          type="button"
                          variant={section.imageInputMode === "url" ? "secondary" : "outline"}
                          size="sm"
                          onClick={() =>
                            updateSection(section.id, { imageInputMode: "url", imageUrl: undefined })
                          }
                        >
                          Link by URL
                        </Button>
                      </div>

                      {section.imageInputMode === "url" ? (
                        <div className="flex flex-col gap-1.5">
                          <Input
                            type="url"
                            aria-label="Image URL"
                            placeholder="https://example.com/tab.png"
                            value={section.imageUrl ?? ""}
                            onChange={(e) =>
                              updateSection(section.id, { imageUrl: e.target.value || undefined })
                            }
                          />
                        </div>
                      ) : (
                        <div>
                          {section.imageUrl ? (
                            <div className="flex items-center gap-2 rounded-md border border-border p-3">
                              <Image size={16} className="text-muted-foreground shrink-0" />
                              <span className="text-sm text-foreground flex-1 truncate">
                                Image uploaded
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs"
                                onClick={() =>
                                  updateSection(section.id, { imageUrl: undefined })
                                }
                              >
                                Remove
                              </Button>
                            </div>
                          ) : (
                            <UploadButton
                              endpoint="tabImageUploader"
                              aria-label="Tab image upload"
                              onClientUploadComplete={(res) => {
                                const file = res[0];
                                if (file) {
                                  updateSection(section.id, { imageUrl: file.ufsUrl });
                                }
                              }}
                              onUploadError={(error) => {
                                updateSection(section.id, { uploadError: error.message });
                              }}
                            />
                          )}
                          {section.uploadError && (
                            <p className="text-xs text-destructive mt-1">
                              Upload failed: {section.uploadError}
                            </p>
                          )}
                        </div>
                      )}

                      {section.imageUrl && (
                        <div className="rounded-md overflow-hidden border border-border">
                          <img
                            src={section.imageUrl}
                            alt="Tab image preview"
                            className="max-w-full h-auto"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {section.type === "goals" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`goals-${section.id}`}>Practice goals</Label>
                  <Textarea
                    id={`goals-${section.id}`}
                    aria-label="Practice goals"
                    placeholder="Describe what the student should practice or achieve..."
                    rows={3}
                    value={section.content}
                    onChange={(e) =>
                      updateSection(section.id, { content: e.target.value })
                    }
                  />
                </div>
              )}

              {section.type === "chords" && (
                <ChordPicker
                  selected={section.content ? (JSON.parse(section.content) as string[]) : []}
                  onChange={(names) =>
                    updateSection(section.id, { content: JSON.stringify(names) })
                  }
                />
              )}
            </CardContent>
          </Card>
        ))}

        {/* Add section button / type picker */}
        {showTypePicker ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(
                [
                  { type: "notes" as SectionType, icon: FileText, label: "Notes" },
                  {
                    type: "youtube" as SectionType,
                    icon: Video,
                    label: "YouTube Video",
                  },
                  { type: "tab" as SectionType, icon: FileMusic, label: "Tab" },
                  {
                    type: "goals" as SectionType,
                    icon: Target,
                    label: "Practice Goals",
                  },
                  {
                    type: "chords" as SectionType,
                    icon: Music,
                    label: "Chord Diagrams",
                  },
                ] as const
              ).map(({ type, icon: Icon, label }) => {
                const disabled = type === "chords" && sections.some((s) => s.type === "chords");
                return (
                  <button
                    key={type}
                    type="button"
                    aria-label={`Add ${label} section`}
                    onClick={() => !disabled && addSection(type)}
                    disabled={disabled}
                    className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border p-4 hover:bg-muted transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Icon size={20} className="text-muted-foreground" />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                );
              })}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start text-muted-foreground"
              onClick={() => setShowTypePicker(false)}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="w-full border-dashed"
            onClick={() => setShowTypePicker(true)}
          >
            <Plus size={16} className="mr-2" />
            Add section
          </Button>
        )}
      </div>

      {/* Server error */}
      {serverError && (
        <p className="text-sm text-destructive" role="alert">
          {serverError}
        </p>
      )}

      {/* Save / Discard */}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          disabled={!canSave}
          onClick={handleSave}
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin mr-2" />
              Saving...
            </>
          ) : mode === "edit" ? (
            "Save changes"
          ) : (
            "Save lesson"
          )}
        </Button>
        <Link
          href={
            mode === "edit" && lessonId
              ? `/dashboard/lessons/${lessonId}`
              : "/dashboard/lessons"
          }
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          {mode === "edit" ? "Discard changes" : "Discard"}
        </Link>
      </div>
    </div>
  );
}
