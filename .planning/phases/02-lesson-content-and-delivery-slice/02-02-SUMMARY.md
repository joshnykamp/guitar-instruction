---
phase: 02-lesson-content-and-delivery-slice
plan: "02"
subsystem: lesson-creation-ui
tags: [lessons, server-actions, client-components, uploadthing, youtube, drizzle]
dependency_graph:
  requires: [02-01-SUMMARY]
  provides: [create-lesson-action, lesson-list-page, lesson-builder-component, lesson-detail-page, youtube-embed, lesson-section-card]
  affects: [02-03-PLAN, 02-04-PLAN, 02-05-PLAN]
tech_stack:
  added: []
  patterns: [server-action-with-role-guard, server-component-data-fetch, client-component-with-state, uploadthing-dropzone, youtube-id-extraction]
key_files:
  created:
    - src/app/dashboard/lessons/actions.ts
    - src/app/dashboard/lessons/page.tsx
    - src/app/dashboard/lessons/new/page.tsx
    - src/components/lessons/lesson-builder.tsx
    - src/components/lessons/youtube-embed.tsx
    - src/components/lessons/lesson-section-card.tsx
    - src/app/dashboard/lessons/[id]/page.tsx
  modified: []
decisions:
  - "Student view in lesson detail renders basic content list (Plan 04 responsibility for tabbed layout) — intentional stub per plan spec D-11"
  - "Used Video icon from lucide-react instead of Youtube (absent in v1.14.x) for YouTube section type picker"
  - "Promise.all pattern for per-lesson section queries on lesson list page — avoids Drizzle IN clause complexity, acceptable at current scale"
metrics:
  duration: "~5 minutes"
  completed: "2026-05-11"
  tasks_completed: 3
  files_created: 7
  files_modified: 0
---

# Phase 02 Plan 02: Lesson Creation Vertical Summary

**One-liner:** Teacher lesson creation vertical with createLessonAction (auth+Zod), card-grid lesson list, add-section LessonBuilder (notes/YouTube/ASCII-tab/Guitar-Pro/goals), YouTube thumbnail preview, and lesson detail page with section rendering and assignment history.

## What Was Built

### Task 1: createLessonAction and lesson list page (commit: 8840b7a)

**`src/app/dashboard/lessons/actions.ts`:**
- `"use server"` directive on line 1
- `createLessonAction(data: unknown)` with teacher role guard (`session.user.role !== "teacher"`)
- Zod validation via `createLessonSchema.safeParse` — returns first error message on failure
- Inserts `lesson` row then iterates sections, inserting each `lessonSection` with sequential `order` index
- Tab sections: writes `fileUrl`, `fileName`, `fileSize` conditionally
- `revalidatePath("/dashboard/lessons")` after successful insert
- Returns `{ success: true, id: lessonId }` or `{ error: string }`

**`src/app/dashboard/lessons/page.tsx`:**
- Server Component (no directive) — fetches session, redirects to `/login` if missing
- Queries lessons filtered by `eq(lesson.teacherId, session.user.id)`, ordered `desc(lesson.createdAt)`
- Fetches sections per lesson via `Promise.all` for section count and unique type badges
- Renders card grid (`grid-cols-1 md:grid-cols-2 gap-6`) with lesson title link, section count, type badges, Edit/Delete ghost buttons (Delete disabled — Plan 05)
- `EmptyState` fallback with `BookOpen` icon and "No lessons yet" heading

### Task 2: LessonBuilder client component and create lesson page (commit: e8f51a2)

**`src/components/lessons/lesson-builder.tsx`:**
- `"use client"` — React Hook Form for title field only (zodResolver), manual `useState` for sections array
- `SectionDraft` type with id, type, content, fileUrl/fileName/fileSize, tabFormat ("text"|"file"), youtubeError
- Add-section flow: "Add section" button opens inline type picker (4 options in `grid-cols-2 md:grid-cols-4`), on type selection adds draft and hides picker
- Notes: Textarea 4 rows
- YouTube: URL Input with onBlur `extractYouTubeVideoId` validation; shows thumbnail preview (`img.youtube.com/vi/{id}/hqdefault.jpg`) on valid ID
- Tab: RadioGroup between "Plain text" (Textarea font-mono 6 rows) and "Guitar Pro file" (UploadDropzone); file shows name + remove button after upload
- Goals: Textarea 3 rows
- Remove button per section with `aria-label="Remove section"`
- `canSave` derived from non-empty title + at least one section + not submitting
- On save: calls `createLessonAction(data)`, routes to `/dashboard/lessons/{id}` on success
- Server error displayed with `role="alert"`, loading state with Loader2 spinner

**`src/app/dashboard/lessons/new/page.tsx`:**
- Thin Server Component — renders `h1 "New lesson"` and `<LessonBuilder />`

### Task 3: Lesson detail page, YouTubeEmbed, LessonSectionCard (commit: 331ea2f)

**`src/components/lessons/youtube-embed.tsx`:**
- No directive — works in Server Components
- Props: `{ videoId, title?, sectionNumber? }` — composes iframe title from lessonTitle + sectionNumber
- `aspect-video w-full rounded-md overflow-hidden` wrapper, iframe with `accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture` allow attribute, `allowFullScreen`

**`src/components/lessons/lesson-section-card.tsx`:**
- No directive — pure display component
- Renders Card with Badge for type label
- notes/goals: `div.whitespace-pre-wrap`
- youtube: `<YouTubeEmbed>` component
- tab (file): download link with FileMusic icon, formatted file size, Download button as anchor
- tab (text): `<pre className="font-mono text-sm overflow-x-auto bg-muted p-4 rounded-md">`

**`src/app/dashboard/lessons/[id]/page.tsx`:**
- Server Component, `params: Promise<{ id: string }>`
- Session auth → `notFound()` if lesson missing
- Teacher view: lesson title (Display 28px/600), metadata row, action row with "Assign to student" link to `/dashboard/assignments?lesson={id}`, "Edit lesson", disabled "Delete lesson"
- Sections queried with `orderBy(asc(lessonSection.order))`, rendered via `<LessonSectionCard>`
- Assignment history: joins `assignment` + `user` + `lessonCompletion`, renders student name, assigned date, completion status (emerald badge or secondary "In progress")
- Student view: checks assignment exists, redirects to `/dashboard` if none, renders basic section list (full tabbed view is Plan 04)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `Youtube` icon not exported by lucide-react v1.14.x**
- **Found during:** Task 2
- **Issue:** `import { Youtube } from "lucide-react"` caused TypeScript error `Module has no exported member 'Youtube'`
- **Fix:** Used `Video` icon instead — visually appropriate for a YouTube video section type indicator in the section picker
- **Files modified:** `src/components/lessons/lesson-builder.tsx`
- **Commit:** e8f51a2

## Known Stubs

**Student lesson detail view** (`src/app/dashboard/lessons/[id]/page.tsx` lines 80-90):
- Students with a valid assignment see a basic flat section list
- Full tabbed layout (shadcn Tabs, tab-per-section-type, D-11) is Plan 04's responsibility
- This is an intentional partial stub per the plan spec: "This will be fully built in Plan 04. For now, render a basic 'Student view coming soon' placeholder"

## Threat Flags

All threats from the plan's threat model are mitigated:

| Threat ID | Mitigation | Location |
|-----------|-----------|---------|
| T-02-04 | `session.user.role !== "teacher"` check before lesson insert | `actions.ts` line 15 |
| T-02-05 | `extractYouTubeVideoId` strict `[a-zA-Z0-9_-]{11}` regex, validated on blur before storing videoId | `lesson-builder.tsx` |
| T-02-06 | Teacher view guarded by `lessonData.teacherId === session.user.id`; student view checks assignment exists | `[id]/page.tsx` |
| T-02-07 | `createLessonSchema.safeParse` rejects invalid section types and malformed data before DB insert | `actions.ts` line 20 |

## Verification Results

- `npx tsc --noEmit` — exits 0
- `npx vitest run` — 33 passed, 16 todo, 0 failed
- All 3 task acceptance criteria: PASS
- Threat model: all 4 threats mitigated

## Self-Check: PASSED
