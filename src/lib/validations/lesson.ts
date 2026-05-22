import { z } from "zod";

// YouTube video ID extraction — handles both youtu.be/ID and youtube.com/watch?v=ID (D-01)
// Returns the 11-character video ID or null if the URL does not match either format.
// T-02-02: strict regex ([a-zA-Z0-9_-]{11}) prevents URL injection into iframe src
export function extractYouTubeVideoId(url: string): string | null {
  // youtu.be/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1] ?? null;

  // youtube.com/watch?v=VIDEO_ID — lookahead ensures we don't truncate IDs longer than 11 chars
  const longMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})(?:[^a-zA-Z0-9_-]|$)/);
  if (longMatch) return longMatch[1] ?? null;

  return null;
}

export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals", "chords"]);

// Discriminated union ensures type-specific field validation (T-02-02: rejects unknown types)
export const sectionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("notes"),
    content: z.string().min(1),
  }),
  z.object({
    type: z.literal("youtube"),
    content: z.string().min(1), // stores extracted videoId
  }),
  z.object({
    type: z.literal("tab"),
    content: z.string().optional(),   // ASCII tab text
    fileUrl: z.string().optional(),   // UploadThing CDN URL (Guitar Pro)
    fileName: z.string().optional(),  // original filename for display
    fileSize: z.number().optional(),  // file size in bytes for display
    imageUrl: z.string().optional(),  // uploaded or linked image URL
  }),
  z.object({
    type: z.literal("goals"),
    content: z.string().min(1),
  }),
  z.object({
    type: z.literal("chords"),
    content: z.string().min(1),  // JSON array string, e.g. '["D","A","G"]'
  }),
]);

// LESS-01: create lesson — title required, at least one section required
export const createLessonSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be 200 characters or less"),
  sections: z.array(sectionSchema).min(1, "At least one section is required"),
});

// LESS-07: assign lesson to a student
export const assignmentSchema = z.object({
  lessonId: z.string().min(1, "Lesson is required"),
  studentId: z.string().min(1, "Student is required"),
});

// D-09: add student by email (simple roster add, no invite flow)
export const addStudentByEmailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

// STUD-03: mark lesson complete
export const markCompleteSchema = z.object({
  assignmentId: z.string().min(1, "Assignment ID is required"),
});

// Inferred TypeScript types
export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type AssignmentInput = z.infer<typeof assignmentSchema>;
export type AddStudentByEmailInput = z.infer<typeof addStudentByEmailSchema>;
export type MarkCompleteInput = z.infer<typeof markCompleteSchema>;
