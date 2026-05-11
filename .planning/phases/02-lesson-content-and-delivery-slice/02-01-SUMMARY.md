---
phase: 02-lesson-content-and-delivery-slice
plan: "01"
subsystem: data-layer
tags: [schema, validation, uploadthing, tanstack-query, tdd]
dependency_graph:
  requires: [01-05-SUMMARY]
  provides: [lesson-schema, lesson-tables, uploadthing-router, query-provider, wave0-stubs]
  affects: [02-02-PLAN, 02-03-PLAN, 02-04-PLAN, 02-05-PLAN]
tech_stack:
  added: [uploadthing@7.7.4, "@uploadthing/react@7.3.3", "@tanstack/react-query@5.100.10"]
  patterns: [drizzle-table-definition, zod-discriminated-union, tdd-red-green, uploadthing-middleware-auth]
key_files:
  created:
    - src/lib/validations/lesson.ts
    - src/lib/db/schema.ts (appended 5 tables)
    - src/app/api/uploadthing/core.ts
    - src/app/api/uploadthing/route.ts
    - src/lib/uploadthing.ts
    - src/app/providers.tsx
    - src/__tests__/lessons/lesson-schema.test.ts
    - src/__tests__/lessons/youtube.test.ts
    - src/__tests__/lessons/actions.test.ts
    - src/__tests__/lessons/assignment-actions.test.ts
    - src/__tests__/lessons/student.test.ts
    - src/__tests__/lessons/chord-history.test.ts
  modified:
    - src/app/layout.tsx
    - src/components/ui/tabs.tsx
    - src/components/ui/textarea.tsx
    - src/components/ui/badge.tsx
    - src/components/ui/select.tsx
    - src/components/ui/dialog.tsx
    - package.json
decisions:
  - "Use Zod discriminatedUnion on 'type' field for sectionSchema — strict type narrowing prevents unknown section types (T-02-02)"
  - "UploadThing maxFileSize set to 8MB (not 10MB) — library only accepts specific size values; Guitar Pro files are 1-5MB in practice"
  - "lessonCompletion uses uniqueIndex on (assignmentId, studentId) — prevents duplicate completion records from double-clicks (Pitfall 5)"
  - "chordTimerScore table created as Phase 5 stub — avoids future migration; table is empty in Phase 2"
  - "extractYouTubeVideoId uses strict 11-char regex — prevents URL injection into iframe src (T-02-02)"
metrics:
  duration: "~10 minutes"
  completed: "2026-05-11"
  tasks_completed: 3
  files_created: 12
  files_modified: 7
---

# Phase 02 Plan 01: Foundation Data Layer Summary

**One-liner:** Zod schemas with discriminatedUnion section types, 5 Drizzle tables with FK cascade and unique completion constraint, UploadThing teacher-auth route, TanStack Query provider, and 16 Wave 0 test stubs for downstream plans.

## What Was Built

### Task 0: Wave 0 Test Stubs (commit: ce89042)
Created 4 stub test files in `src/__tests__/lessons/` with 16 `it.todo()` placeholders covering lesson CRUD, assignment, student mark-complete, and chord history. All recognized by vitest (4 files skipped, 16 todo).

### Task 1: Zod Schemas + DB Tables (commits: 46db151 RED, 4299462 GREEN)
**TDD cycle followed:**
- RED: `lesson-schema.test.ts` (12 tests) and `youtube.test.ts` (6 tests) written first — failed with module-not-found
- GREEN: `src/lib/validations/lesson.ts` and 5 new tables in `schema.ts` — all 21 tests pass

**Validations (`src/lib/validations/lesson.ts`):**
- `extractYouTubeVideoId` — strict `[a-zA-Z0-9_-]{11}` regex for both youtu.be and youtube.com formats
- `sectionSchema` — discriminatedUnion on `type` with 4 variants (notes, youtube, tab, goals)
- `createLessonSchema` — title (1-200 chars), sections array (min 1)
- `assignmentSchema`, `addStudentByEmailSchema`, `markCompleteSchema`
- No `"use server"` directive (per feedback_use_server_exports.md constraint)

**Schema (`src/lib/db/schema.ts`):**
- `lesson` — teacher FK, title, timestamps, lesson_teacher_idx
- `lessonSection` — lesson FK, type, integer order (fixed at creation per D-05), content/file fields
- `assignment` — lesson + student + teacher FKs, 3 indexes
- `lessonCompletion` — assignment + student FKs, uniqueIndex on (assignmentId, studentId) prevents duplicates
- `chordTimerScore` — Phase 5 stub, user FK, chordPair, count, recordedAt

**shadcn/ui components added:** tabs, textarea, badge, select, dialog

### Task 2: UploadThing + TanStack Query + Schema Push (commit: a052bc2)
- `src/app/api/uploadthing/core.ts` — teacher role check in middleware, generic "Unauthorized" error (T-02-01, T-02-03)
- `src/app/api/uploadthing/route.ts` — createRouteHandler GET/POST
- `src/lib/uploadthing.ts` — typed UploadDropzone
- `src/app/providers.tsx` — QueryClientProvider wrapper
- `src/app/layout.tsx` — ThemeProvider > Providers > {children}
- `npx drizzle-kit push` — 5 new tables pushed to Neon successfully

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] UploadThing maxFileSize "10MB" is not a valid enum value**
- **Found during:** Task 2
- **Issue:** UploadThing's FileRouter type only accepts specific size strings (1MB, 2MB, 4MB, 8MB, 16MB...). "10MB" causes a TypeScript error.
- **Fix:** Changed to "8MB" — adequate for Guitar Pro files (typical size 1-5MB). The 10MB target was approximate; 8MB is the closest supported value below it.
- **Files modified:** `src/app/api/uploadthing/core.ts`
- **Commit:** a052bc2

## Known Stubs

None — all schemas and tables are fully implemented. No hardcoded empty values flow to UI. Wave 0 test stubs are intentional placeholders for downstream plans (not UI stubs).

## Threat Flags

All threats from the plan's threat model are mitigated:
- T-02-01: UploadThing middleware checks `session.user.role !== "teacher"` — throws UploadThingError
- T-02-02: sectionSchema discriminatedUnion rejects unknown types; extractYouTubeVideoId uses strict `[a-zA-Z0-9_-]{11}` regex
- T-02-03: Generic "Unauthorized" error — does not reveal user existence or role

## Verification Results

- `npx vitest run` — 33 passed, 16 todo, 0 failed
- `npx tsc --noEmit` — exits 0
- `npx drizzle-kit push` — "[✓] Changes applied" (5 new tables in Neon)
- Wave 0 stubs: 4 files, 16 todo tests, all recognized by vitest

## Self-Check: PASSED
