import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Test helpers for the student detail page's Assigned Lessons section.
// These tests validate the helper logic and structural requirements of the
// server component before the implementation is added.

// formatDate helper — same pattern as assignments page
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Helper: read the student detail page source
const PAGE_PATH = resolve(
  __dirname,
  "../../app/dashboard/students/[studentId]/page.tsx"
);
function getPageSource(): string {
  return readFileSync(PAGE_PATH, "utf-8");
}

describe("Assigned Lessons section — student detail page", () => {
  // Test 1: Page source contains "Assigned Lessons" as section heading
  it("renders an 'Assigned Lessons' heading in the page", () => {
    const src = getPageSource();
    expect(src).toContain("Assigned Lessons");
  });

  // Test 2: Page imports required schema tables
  it("imports assignment, lesson, and lessonCompletion from schema", () => {
    const src = getPageSource();
    expect(src).toContain("assignment");
    expect(src).toContain("lessonCompletion");
    expect(src).toContain("from \"@/lib/db/schema\"");
  });

  // Test 3: Completed badge uses emerald styling
  it("completed badge uses emerald styling class", () => {
    const src = getPageSource();
    expect(src).toContain("bg-emerald-400/10");
    expect(src).toContain("text-emerald-400");
  });

  // Test 4: In-progress badge uses secondary variant
  it("in-progress badge uses variant=\"secondary\" and text 'In progress'", () => {
    const src = getPageSource();
    expect(src).toContain('variant="secondary"');
    expect(src).toContain("In progress");
  });

  // Test 5: Empty state uses EmptyState component with correct heading
  it("EmptyState has heading 'No lessons assigned yet.'", () => {
    const src = getPageSource();
    expect(src).toContain("No lessons assigned yet.");
  });

  // Test 6: Query filters by both teacherId and studentId
  it("query filters by assignment.teacherId and assignment.studentId", () => {
    const src = getPageSource();
    expect(src).toContain("assignment.teacherId");
    expect(src).toContain("assignment.studentId");
  });

  // Test 7: Query orders by assignment.createdAt DESC
  it("query orders by desc(assignment.createdAt)", () => {
    const src = getPageSource();
    expect(src).toContain("desc(assignment.createdAt)");
  });

  // Test 8: formatDate helper formats dates correctly
  it("formatDate produces human-readable date strings", () => {
    const date = new Date("2025-11-03T12:00:00Z");
    const result = formatDate(date);
    // Should produce something like "Nov 3, 2025"
    expect(result).toMatch(/Nov\s+\d,\s+2025/);
  });

  // Test 9: Lesson title links to /dashboard/lessons/[id]
  it("lesson title links to /dashboard/lessons route", () => {
    const src = getPageSource();
    expect(src).toContain("dashboard/lessons");
  });

  // Test 10: leftJoin with lessonCompletion on assignmentId
  it("uses leftJoin with lessonCompletion on eq(lessonCompletion.assignmentId, assignment.id)", () => {
    const src = getPageSource();
    expect(src).toContain("leftJoin");
    expect(src).toContain("lessonCompletion.assignmentId");
  });
});
