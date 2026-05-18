import { describe, it, expect } from "vitest";
import {
  createLessonSchema,
  sectionSchema,
  assignmentSchema,
  addStudentByEmailSchema,
  markCompleteSchema,
} from "@/lib/validations/lesson";

// LESS-01: createLessonSchema validates title + sections
describe("createLessonSchema", () => {
  it("rejects empty title", () => {
    const result = createLessonSchema.safeParse({
      title: "",
      sections: [{ type: "notes", content: "Some notes" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty sections array", () => {
    const result = createLessonSchema.safeParse({
      title: "My Lesson",
      sections: [],
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid title and one notes section", () => {
    const result = createLessonSchema.safeParse({
      title: "My Lesson",
      sections: [{ type: "notes", content: "Some notes" }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects title longer than 200 characters", () => {
    const result = createLessonSchema.safeParse({
      title: "a".repeat(201),
      sections: [{ type: "notes", content: "Some notes" }],
    });
    expect(result.success).toBe(false);
  });
});

// sectionSchema discriminatedUnion
describe("sectionSchema", () => {
  it("accepts notes type with valid content", () => {
    const result = sectionSchema.safeParse({ type: "notes", content: "Here are some notes." });
    expect(result.success).toBe(true);
  });

  it("accepts youtube type with valid content (videoId)", () => {
    const result = sectionSchema.safeParse({ type: "youtube", content: "abc12345678" });
    expect(result.success).toBe(true);
  });

  it("accepts tab type with optional content and file fields", () => {
    const result = sectionSchema.safeParse({
      type: "tab",
      content: "e|--0--2--|",
      fileUrl: undefined,
    });
    expect(result.success).toBe(true);
  });

  it("accepts goals type with valid content", () => {
    const result = sectionSchema.safeParse({ type: "goals", content: "Practice C to G chord change." });
    expect(result.success).toBe(true);
  });

  it("rejects unknown type value", () => {
    const result = sectionSchema.safeParse({ type: "video", content: "something" });
    expect(result.success).toBe(false);
  });

  it("accepts chords type with valid JSON array content", () => {
    const result = sectionSchema.safeParse({ type: "chords", content: '["D","A","G"]' });
    expect(result.success).toBe(true);
  });

  it("rejects chords type with empty content", () => {
    const result = sectionSchema.safeParse({ type: "chords", content: "" });
    expect(result.success).toBe(false);
  });
});

// LESS-07: assignmentSchema
describe("assignmentSchema", () => {
  it("rejects empty lessonId", () => {
    const result = assignmentSchema.safeParse({ lessonId: "", studentId: "student-1" });
    expect(result.success).toBe(false);
  });

  it("accepts valid lessonId and studentId", () => {
    const result = assignmentSchema.safeParse({
      lessonId: "lesson-abc",
      studentId: "student-xyz",
    });
    expect(result.success).toBe(true);
  });
});

// D-09: addStudentByEmailSchema
describe("addStudentByEmailSchema", () => {
  it("rejects invalid email format", () => {
    const result = addStudentByEmailSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("accepts valid email", () => {
    const result = addStudentByEmailSchema.safeParse({ email: "student@example.com" });
    expect(result.success).toBe(true);
  });
});

// STUD-03: markCompleteSchema
describe("markCompleteSchema", () => {
  it("rejects empty assignmentId", () => {
    const result = markCompleteSchema.safeParse({ assignmentId: "" });
    expect(result.success).toBe(false);
  });

  it("accepts valid assignmentId", () => {
    const result = markCompleteSchema.safeParse({ assignmentId: "assignment-123" });
    expect(result.success).toBe(true);
  });
});
