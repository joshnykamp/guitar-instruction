# Research Summary — Guitar Instruction Platform

## Executive Summary

This is a private guitar instruction platform occupying a distinct niche between studio-management tools (My Music Staff, Duet) and self-directed learning apps (JustinGuitar, Yousician). The core product loop: a teacher creates structured lessons (notes + YouTube embed + tab content + practice goals), assigns them to specific students, and tracks completion. Two interactive tools — a chord change timer with score persistence and a stateless fretboard explorer/quiz — provide practice utility that no competing teacher-managed platform bundles in a single product.

## Stack

**Verified versions (2026-05-10):**

| Layer | Choice | Version |
|-------|--------|---------|
| Frontend | Next.js (App Router) | 16.2.6 |
| UI framework | React | 19.2.x |
| Language | TypeScript | 6.x |
| Auth | Better Auth + Organization plugin | 1.6.x |
| Database | Neon (serverless Postgres) | — |
| ORM | Drizzle ORM | 0.45.x |
| File storage | UploadThing | 7.7.x |
| Interactive canvas | react-konva | 19.2.x |
| UI components | shadcn/ui + Tailwind | 4.3.x |
| Server state | TanStack Query | 5.x |
| Client state | Zustand | 5.x |
| Validation | Zod | 4.x |
| Email | Resend | 6.x |

**Key decisions:**
- react-konva for the fretboard (144 interactive cells — canvas outperforms 144 SVG DOM nodes)
- Better Auth Organization plugin for session role claims + custom `TeacherStudent` join table (handles students belonging to multiple teachers simultaneously)
- YouTube-only video embeds (no hosting/transcoding complexity)
- UploadThing for tab file uploads (abstracts S3/R2 bucket management)

## Features

**Table stakes (must have):**
- Teacher/student auth with role-scoped access
- Student roster management (invite + self-register paths)
- Lesson CRUD with mixed content: notes, YouTube embeds, tab (text/image/file), practice goals
- Lesson assignment to individual students
- Student lesson view and mark-complete
- Teacher engagement view (who viewed, who completed)
- Chord Change Timer with score persistence
- Fretboard Explorer/Quiz tool

**Differentiators:**
- Chord timer integrated with teacher platform (not a standalone app)
- Mixed tab format support (teachers use what they have)
- Fretboard tool in two modes (explore + quiz)

**Explicitly deferred:**
- Group assignment, email notifications, analytics beyond completion
- Video hosting/billing/live lessons
- Public access without login

## Architecture

**Multi-tenancy:** Shared-database, shared-schema, row-scoped via `teacherId` FK on all tenant-owned resources. Every Server Action derives `teacherId` from `session.user.id` — never from request body.

**Route groups:** `/(auth)`, `/(teacher)`, `/(student)`, `/(shared)`

**Key entities:** User, TeacherStudent (join), Lesson, LessonContent, LessonAssignment, LessonProgress (with `viewedAt`/`completedAt` DateTime fields), ChordTimerScore (with `chordA`, `chordB`, `durationSeconds`, `count`)

**Authorization:** `proxy.ts` handles route-level redirects; Server Actions re-verify session and role on every mutation.

## Critical Pitfalls

1. **Flat role model** — Use explicit `TeacherStudent` join table from migration one. Never a simple `role` enum on User.
2. **IDOR on lesson queries** — Always query through relationship graph, return 404 not 403.
3. **Content before assignment flow** — Complete thin assign→view→complete slice before adding content richness. Building rich content types before the student view is proven requires rework.
4. **Progress as boolean** — Use `viewedAt: DateTime?` and `completedAt: DateTime?`. Booleans permanently lose temporal data.
5. **Chord timer score without chord context** — Always persist `chordA`, `chordB`, `durationSeconds` alongside the count.
6. **Fretboard fixed pixel dimensions** — react-konva needs a ResizeObserver to pass container width programmatically. Fixed pixels cause mobile overflow.
7. **Dark theme leakage** — Set `color-scheme: dark` on `:root` in Phase 1. Lazy dark-mode (just class toggling) leaks browser default light backgrounds in third-party embeds (YouTube iframe, file inputs).

## Suggested Phase Order

1. **Auth, Roles, and Dark Theme Baseline** — TeacherStudent join table, proxy.ts, Better Auth config, dark theme foundation
2. **Lesson Content and Delivery Slice** — Lesson CRUD + assignment + student view + mark-complete (all in one phase to avoid content-before-flow rewrite risk)
3. **Student Onboarding and Roster** — Invite flow, self-registration, roster UI
4. **Chord Change Timer** — Client state (Zustand) + score persistence
5. **Fretboard Tool** — react-konva canvas, responsive sizing, explore/quiz modes
6. **Polish and Self-Registration Connect** — Teacher connect codes, UI hardening

## Research Flags for Planning

- Phase 2: UploadThing magic byte validation API surface (verify at planning time)
- Phase 1: Better Auth org plugin + custom TeacherStudent table interaction (spike early)
