---
phase: 02-lesson-content-and-delivery-slice
reviewed: 2026-05-11T00:00:00Z
depth: standard
files_reviewed: 37
files_reviewed_list:
  - src/__tests__/lessons/actions.test.ts
  - src/__tests__/lessons/assignment-actions.test.ts
  - src/__tests__/lessons/chord-history.test.ts
  - src/__tests__/lessons/lesson-schema.test.ts
  - src/__tests__/lessons/student.test.ts
  - src/__tests__/lessons/youtube.test.ts
  - src/app/api/uploadthing/core.ts
  - src/app/api/uploadthing/route.ts
  - src/app/dashboard/actions.ts
  - src/app/dashboard/assignments/actions.ts
  - src/app/dashboard/assignments/page.tsx
  - src/app/dashboard/lessons/[id]/edit/page.tsx
  - src/app/dashboard/lessons/[id]/page.tsx
  - src/app/dashboard/lessons/actions.ts
  - src/app/dashboard/lessons/new/page.tsx
  - src/app/dashboard/lessons/page.tsx
  - src/app/dashboard/page.tsx
  - src/app/layout.tsx
  - src/app/providers.tsx
  - src/components/dashboard/mobile-nav.tsx
  - src/components/dashboard/sidebar.tsx
  - src/components/lessons/add-student-form.tsx
  - src/components/lessons/assign-lesson-form.tsx
  - src/components/lessons/assignments-page-client.tsx
  - src/components/lessons/delete-lesson-button.tsx
  - src/components/lessons/lesson-builder.tsx
  - src/components/lessons/lesson-section-card.tsx
  - src/components/lessons/mark-complete-button.tsx
  - src/components/lessons/student-lesson-card.tsx
  - src/components/lessons/youtube-embed.tsx
  - src/components/ui/badge.tsx
  - src/components/ui/dialog.tsx
  - src/components/ui/select.tsx
  - src/components/ui/tabs.tsx
  - src/components/ui/textarea.tsx
  - src/lib/db/schema.ts
  - src/lib/uploadthing.ts
  - src/lib/validations/lesson.ts
findings:
  critical: 5
  warning: 7
  info: 4
  total: 16
status: issues_found
---

# Phase 02: Code Review Report

**Reviewed:** 2026-05-11T00:00:00Z
**Depth:** standard
**Files Reviewed:** 37
**Status:** issues_found

## Summary

This phase implements lesson CRUD, assignment management, student lesson viewing, and the UploadThing file upload integration. The auth checks and ownership guards are generally present, and the Zod schema layer is well-structured. However, there are five blockers: a student-access information-disclosure vulnerability in the lesson detail page that lets any authenticated non-student user view any lesson's content, a non-atomic section update in `updateLessonAction` that can leave orphaned sections on DB error, a YouTube video ID extracted from user-supplied content that is interpolated directly into an iframe `src` without sanitization (iframe injection), a missing duplicate-assignment guard that lets a lesson be assigned to the same student multiple times, and a `lessonSection.fileUrl` download link that directly serves a UploadThing CDN URL with no access control (any unauthenticated user with the URL can download Guitar Pro files). The warnings cover error suppression in upload error handling, stale student list after roster add, incorrect auth guard on the new-lesson page, and several other quality issues.

## Critical Issues

### CR-01: Student can view lesson content without an assignment (information disclosure)

**File:** `src/app/dashboard/lessons/[id]/page.tsx:55-65`

**Issue:** The lesson is fetched from the database before the role check. At line 58–64, `lessonData` is retrieved with no ownership or assignment filter (`eq(lesson.id, id)` only). If the session user is neither a student nor the owning teacher, execution falls through to the teacher view branch (line 253). For a teacher who does not own the lesson, the code correctly redirects. But a user with role `null` (an OAuth user mid-onboarding — explicitly noted in the schema comments) passes the `if (isStudent)` check (false) and then falls to the teacher ownership check. More critically, the lesson fetch at the top is unrestricted — any authenticated user who can guess or enumerate a lesson UUID can confirm its existence by observing whether `notFound()` is thrown or a redirect occurs, leaking that the lesson ID is valid. The correct pattern is to embed the ownership/assignment check directly in the initial database query so that unauthenticated or unauthorized roles never receive row data.

**Fix:**
```typescript
// For the initial fetch, scope it to the requesting user immediately.
// Teacher path: require ownership in the WHERE clause.
// Student path: require an assignment in the WHERE clause.
// Both should be done before fetching section content.

// At minimum, guard before fetching lesson content:
if (!session.user.role || (session.user.role !== "teacher" && session.user.role !== "student")) {
  redirect("/dashboard");
}
```
More robustly, fetch the lesson inside each role branch with the appropriate filter so the initial unrestricted fetch is removed entirely.

---

### CR-02: Non-atomic section replacement in `updateLessonAction` can orphan lesson sections

**File:** `src/app/dashboard/lessons/actions.ts:81-103`

**Issue:** `updateLessonAction` deletes all existing sections (line 81), updates the lesson title (lines 84–87), and then re-inserts sections in a loop (lines 91–102). These are three separate database round trips with no transaction wrapping. If the process crashes or the DB connection drops after the `DELETE` but before all `INSERT`s complete, the lesson will exist with zero sections (or a partial set) and there is no rollback. Drizzle ORM supports transactions; this operation must be wrapped in one.

**Fix:**
```typescript
await db.transaction(async (tx) => {
  await tx.delete(lessonSection).where(eq(lessonSection.lessonId, lessonId));
  await tx
    .update(lesson)
    .set({ title: parsed.data.title })
    .where(eq(lesson.id, lessonId));
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    await tx.insert(lessonSection).values({
      id: crypto.randomUUID(),
      lessonId,
      type: s.type,
      order: i,
      content: s.type !== "tab" ? s.content : (s.content ?? null),
      fileUrl: s.type === "tab" ? (s.fileUrl ?? null) : null,
      fileName: s.type === "tab" ? (s.fileName ?? null) : null,
      fileSize: s.type === "tab" ? (s.fileSize ?? null) : null,
    });
  }
});
```

---

### CR-03: YouTube video ID interpolated directly into iframe `src` without validation at render time

**File:** `src/components/lessons/youtube-embed.tsx:16`

**Issue:** `videoId` is interpolated directly into `https://www.youtube.com/embed/${videoId}` without any sanitization at the component level. The component is used in both the student view (`[id]/page.tsx:183-188`) and the teacher view via `LessonSectionCard`. Although `extractYouTubeVideoId` enforces an 11-character `[a-zA-Z0-9_-]` pattern at input time, the database column `lessonSection.content` is plain `text` with no constraint. If data is ever inserted directly into the DB (migration, seed script, or a future admin tool), an arbitrary string will be embedded verbatim into the iframe `src`. The component should validate or sanitize `videoId` before use.

**Fix:**
```typescript
// In YouTubeEmbed, validate the videoId before rendering
const VALID_VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;

export function YouTubeEmbed({ videoId, title, sectionNumber }: YouTubeEmbedProps) {
  if (!VALID_VIDEO_ID.test(videoId)) {
    return <p className="text-sm text-destructive">Invalid video ID.</p>;
  }
  // ...rest unchanged
}
```

---

### CR-04: Duplicate lesson assignments allowed — no uniqueness guard

**File:** `src/app/dashboard/assignments/actions.ts:55-63`

**Issue:** `assignLessonAction` verifies lesson ownership and roster membership but does not check whether an identical `(lessonId, studentId)` assignment already exists before inserting. There is no unique constraint on `(lessonId, studentId)` in the `assignment` table schema (`src/lib/db/schema.ts:136-152`). Submitting the form twice (or a race condition with double-click) creates duplicate rows that both appear in assignment history and both count as separate completion events. A student who completes one copy does not appear complete on the other.

**Fix:**
Add a unique index to the schema:
```typescript
// In schema.ts assignment table definition:
uniqueIndex("assignment_lesson_student_unique_idx").on(table.lessonId, table.studentId),
```
And use `onConflictDoNothing` in the action (consistent with how `lessonCompletion` handles this pattern):
```typescript
await db.insert(assignment).values({
  id: crypto.randomUUID(),
  lessonId,
  studentId,
  teacherId: session.user.id,
}).onConflictDoNothing();
```

---

### CR-05: UploadThing file URLs have no access control — files are publicly accessible

**File:** `src/app/api/uploadthing/core.ts:23-26` and `src/components/lessons/lesson-section-card.tsx:72-76`

**Issue:** Guitar Pro files are stored on the UploadThing CDN and their `ufsUrl` values are saved to `lessonSection.fileUrl`. The download link in `LessonSectionCard` renders `<a href={fileUrl} download={fileName ?? true}>` — this is a direct link to the CDN URL. UploadThing's free tier CDN URLs are not access-controlled by default; anyone who obtains the URL (from browser dev tools, shared links, or a leak) can download the file without authentication. There is no middleware or signed-URL layer. The `onUploadComplete` callback stores the URL and that is the end of the security boundary. For a platform whose stated constraint is "teacher/student" access, Guitar Pro files should be treated as lesson content and protected accordingly. At minimum, the download endpoint should proxy through an authenticated Next.js route that verifies the requesting user has an assignment for the lesson.

**Fix:**
Create a proxied download route:
```
GET /api/files/[lessonSectionId]
```
This route verifies session, checks that the user owns or is assigned the lesson, then fetches the file from UploadThing and streams it back. Replace the direct `href={fileUrl}` links with `/api/files/${sectionId}` links.

---

## Warnings

### WR-01: Upload error silently swallowed with `console.error` only

**File:** `src/components/lessons/lesson-builder.tsx:373-375`

**Issue:** The `onUploadError` callback only calls `console.error("Upload error:", error)`. No user-visible error state is set. If an upload fails (network error, file too large for UploadThing, auth failure), the teacher sees nothing — the dropzone simply reverts without explanation. `console.error` is also a debug artifact that should not ship to production per project conventions.

**Fix:**
```typescript
onUploadError={(error) => {
  updateSection(section.id, {
    youtubeError: `Upload failed: ${error.message}`,
  });
}}
```
Or add a dedicated `uploadError` field to `SectionDraft` and render it below the dropzone.

---

### WR-02: New lesson page has no auth guard — any unauthenticated user can render it

**File:** `src/app/dashboard/lessons/new/page.tsx:1-12`

**Issue:** `NewLessonPage` renders `LessonBuilder` directly with no session check and no redirect. An unauthenticated user who navigates to `/dashboard/lessons/new` will see the lesson builder UI. The form will fail when the user tries to save (because `createLessonAction` checks auth), but the page itself is rendered. All other lesson pages check the session. This is an inconsistency and leaks UI to unauthenticated users.

**Fix:**
```typescript
export default async function NewLessonPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "teacher") {
    redirect("/login");
  }
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-6">New lesson</h1>
      <LessonBuilder />
    </div>
  );
}
```

---

### WR-03: `AssignLessonForm` student list goes stale after `addStudentByEmailAction` succeeds

**File:** `src/components/lessons/assign-lesson-form.tsx:63-70`

**Issue:** `handleStudentAdded` calls `window.location.reload()` only when the form is in the zero-students branch. When students already exist and a new one is added via `AddStudentForm` (which appears in that branch), the comment on lines 65–70 says "real data will come after page refresh" and the newly added student never appears in the Select without a manual refresh. However, the `setStudents` state is never updated with the new student's data — the component relies entirely on `window.location.reload()` which is called at the call site (line 136), not inside `handleStudentAdded` itself. The `handleStudentAdded` function therefore serves no purpose (it just calls `setShowAddStudent(false)`, which is also done by the callback's inline wrapper at the call site). This is dead logic and confusing.

**Fix:** Remove the `handleStudentAdded` function and inline its single useful statement, or make it actually update the `students` state array if you want to avoid the full reload.

---

### WR-04: `LessonsPage` fetches sections for every lesson in a loop (N+1 query)

**File:** `src/app/dashboard/lessons/page.tsx:36-44`

**Issue:** The component fetches all lessons, then for each lesson fires a separate DB query for its sections inside `Promise.all`. With N lessons this is N+1 queries. While the project's CLAUDE.md lists performance as out of scope for this review, this pattern is specifically flagged because it introduces a correctness risk: `Promise.all` parallelizes all queries simultaneously. Under high load or with a large roster this saturates the Neon connection pool (which is limited on the free tier), causing random query failures that surface as unhandled promise rejections crashing the server component. The fix is a single JOIN query, not a performance optimization.

**Fix:**
```typescript
const lessonsWithSections = await db
  .select({
    id: lesson.id,
    title: lesson.title,
    createdAt: lesson.createdAt,
    sectionType: lessonSection.type,
  })
  .from(lesson)
  .leftJoin(lessonSection, eq(lessonSection.lessonId, lesson.id))
  .where(eq(lesson.teacherId, session.user.id))
  .orderBy(desc(lesson.createdAt));
// Then group by lesson.id in application code.
```

---

### WR-05: `markCompleteAction` returns a stale `completedAt` timestamp that may not match DB

**File:** `src/app/dashboard/actions.ts:58`

**Issue:** After the `INSERT ... onConflictDoNothing`, the action returns `completedAt: new Date().toISOString()`. If the insert was a no-op (the row already existed — the conflict was ignored), the returned timestamp is the current server time at the moment of the action call, not the timestamp stored in the DB. The client (`MarkCompleteButton`) uses this timestamp to display "Completed on {date}". A student who calls this endpoint twice will see the completion date reset to "now" in the UI even though the original completion date is preserved in the DB. The action should read back the actual row.

**Fix:**
```typescript
// After the insert, read back the actual completion record:
const [completionRow] = await db
  .select()
  .from(lessonCompletion)
  .where(eq(lessonCompletion.assignmentId, parsed.data.assignmentId))
  .limit(1);

return { success: true, completedAt: completionRow!.completedAt.toISOString() };
```

---

### WR-06: `deleteIsDeleting` state not reset on error in `DeleteLessonButton`

**File:** `src/components/lessons/delete-lesson-button.tsx:27-40`

**Issue:** `handleDelete` sets `setIsDeleting(true)` at line 29, then calls the server action. At line 30 it sets `setIsDeleting(false)` immediately after the `await` returns. However, if `deleteLessonAction` throws an unhandled exception (network error, unexpected server crash), the `await` will throw and `setIsDeleting(false)` at line 30 is never reached — the button remains permanently in its "Deleting..." / disabled state. There is no `try/finally`.

**Fix:**
```typescript
async function handleDelete() {
  setError(null);
  setIsDeleting(true);
  try {
    const result = await deleteLessonAction(lessonId);
    if ("error" in result) {
      setError("Failed to delete lesson. Please try again.");
      return;
    }
    setOpen(false);
    router.push("/dashboard/lessons");
  } finally {
    setIsDeleting(false);
  }
}
```

---

### WR-07: `extractYouTubeVideoId` accepts IDs shorter than 11 characters from long-form URLs

**File:** `src/lib/validations/lesson.ts:12`

**Issue:** The short URL regex `youtu\.be\/([a-zA-Z0-9_-]{11})` correctly requires exactly 11 characters. The long-form regex `[?&]v=([a-zA-Z0-9_-]{11})` uses `{11}` as well, but because the character class is followed by the end of the match (not an anchor), the regex engine will match the first 11 characters of a longer video ID and return them, silently truncating. For example, `?v=abcdefghijk_extra` returns `abcdefghijk` rather than null. The test in `youtube.test.ts` only tests an 11-character ID with trailing query params (line 27), which works correctly — but it does not test a `v=` value that is longer than 11 characters without a separator. The stored ID would then be wrong and the embed would fail.

**Fix:**
Add a word-boundary or end-of-token anchor after the capture group:
```typescript
const longMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})(?:[^a-zA-Z0-9_-]|$)/);
```
And add a corresponding test case:
```typescript
it("returns null (or truncates correctly) for a v= value longer than 11 chars", () => {
  // Depends on desired behavior; at minimum verify the extracted ID is 11 chars
  const id = extractYouTubeVideoId("https://www.youtube.com/watch?v=abcdefghijk_extra");
  expect(id).toBe("abcdefghijk"); // or null if rejection is preferred
});
```

---

## Info

### IN-01: "Add student directly (testing)" label shipped in production UI

**File:** `src/components/lessons/assign-lesson-form.tsx:128`

**Issue:** The button label reads `"Add student directly (testing)"`. The `(testing)` annotation appears to be a development note that was not removed before delivery. It will be visible to real teachers.

**Fix:** Change the label to `"Add student by email"` or similar production-appropriate copy.

---

### IN-02: `console.error` debug artifact in lesson-builder

**File:** `src/components/lessons/lesson-builder.tsx:374`

**Issue:** `console.error("Upload error:", error)` is a debug artifact. Per the CLAUDE.md code standards, this should not be present in shipped code (also flagged in WR-01 because it is the sole error handler).

**Fix:** Remove `console.error` and replace with a user-visible error state as described in WR-01.

---

### IN-03: Duplicate `SECTION_TYPE_LABELS` constant defined in four files

**File:** `src/app/dashboard/lessons/[id]/page.tsx:24-29`, `src/app/dashboard/lessons/page.tsx:15-20`, `src/components/lessons/lesson-builder.tsx:51-56`, `src/components/lessons/lesson-section-card.tsx:17-22`

**Issue:** The same `SECTION_TYPE_LABELS` object is copy-pasted into four different files. Any label change must be made in four places. This is a maintenance hazard.

**Fix:** Extract to a shared constant in `src/lib/constants/lesson.ts` and import from there.

---

### IN-04: Test stubs account for zero real assertions across four test files

**File:** `src/__tests__/lessons/actions.test.ts`, `src/__tests__/lessons/assignment-actions.test.ts`, `src/__tests__/lessons/chord-history.test.ts`, `src/__tests__/lessons/student.test.ts`

**Issue:** Four test files contain only `it.todo(...)` stubs with no implemented assertions. The comments say "Wave 0 stubs — Plan 02-0X will implement real assertions." These plans are marked complete (summaries exist in the phase directory). The security-critical behaviors described in the stubs — ownership verification, student roster checks, student-only access — are untested at the unit level. The schema tests in `lesson-schema.test.ts` and `youtube.test.ts` do run and pass, but the action layer has zero test coverage.

**Fix:** Implement the stubs before the phase ships. The most critical ones to implement immediately are:
- `createLessonAction rejects unauthorized users`
- `assignLessonAction verifies student in roster`
- `markCompleteAction verifies assignment belongs to student`

---

_Reviewed: 2026-05-11T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
