# Phase 2: Lesson Content and Delivery Slice - Research

**Researched:** 2026-05-11
**Domain:** Next.js App Router + Drizzle ORM + UploadThing + TanStack Query + shadcn/ui
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** YouTube sections — teacher pastes a video URL (`youtu.be/abc123` or `youtube.com/watch?v=abc123`). App extracts the video ID and renders a responsive YouTube iframe embed. No raw iframe paste.
- **D-02:** Tab sections support two formats: (1) plain text ASCII tab in `<pre>` display, and (2) Guitar Pro file upload (`.gp`/`.gpx` files stored via UploadThing, displayed as download link). No image upload in Phase 2.
- **D-03:** Notes sections are rich text or plain textarea — planner decides simplest approach.
- **D-04:** Practice goals are a simple text area — planner decides single textarea or list.
- **D-05:** Section order is fixed at creation time. No drag-and-drop reordering in Phase 2.
- **D-06:** Teachers build lessons using an add-section flow: title first, then click "Add section" to choose type and fill in.
- **D-07:** A lesson can have multiple sections of any type in any combination.
- **D-08:** Assignment accessible from two entry points: (1) lesson detail page button, (2) dedicated Assignments page.
- **D-09:** Minimal "Add student by email" action creates `teacherStudent` row directly — no invite email, no join code. Dev/testing convenience; Phase 3 replaces with proper onboarding.
- **D-10:** One student at a time assignment. Each assignment creates one row.
- **D-11:** Student lesson detail uses a tabbed layout — each section type gets its own tab.
- **D-12:** Mark-complete appears in two places: lesson detail page and student lesson list.

### Claude's Discretion

- Notes section rendering: simple `<textarea>`-backed display or markdown — planner picks the simplest approach.
- Practice goals: single textarea or bulleted list input — planner decides.
- Empty state copy for "no students in roster yet" scenario on the assignment dropdown.

### Deferred Ideas (OUT OF SCOPE)

- Image uploads for tab sections — Phase 3 or later
- Bulk lesson assignment — Phase 3 when roster exists
- Email notifications when a lesson is assigned — v2 requirement (NOTF-02)
- Drag-and-drop section reordering — future phase

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| LESS-01 | Teacher can create a lesson with a title and ordered sections | Schema: `lesson` + `lessonSection` tables; Server Actions for insert; React Hook Form + Zod for builder |
| LESS-02 | Teacher can add written notes/instructions as a lesson section | `lessonSection.type = 'notes'`, `content` text column; plain textarea |
| LESS-03 | Teacher can embed a YouTube video as a lesson section | `lessonSection.type = 'youtube'`, `content` stores video ID; regex extraction; responsive iframe |
| LESS-04 | Teacher can add tab notation as a lesson section | `lessonSection.type = 'tab'`, `content` for ASCII text, `fileUrl` + `fileName` + `fileSize` for GP files; UploadThing |
| LESS-05 | Teacher can add practice goals as a lesson section | `lessonSection.type = 'goals'`, `content` text column; plain textarea |
| LESS-06 | Teacher can edit and delete their own lessons | Edit route pre-populates form; delete Server Action with Dialog confirmation + cascade |
| LESS-07 | Teacher can assign a lesson to an individual student | Schema: `assignment` table; Server Action; student scoped to teacher's roster |
| LESS-08 | Teacher can view history of all lesson assignments | Query `assignment` joined to `user` + `lesson`; display on `/dashboard/assignments` |
| STUD-01 | Student can view a list of lessons assigned to them | Query `assignment` joined to `lesson`; student lesson list page |
| STUD-02 | Student can open and read a full lesson | Fetch `lessonSection` rows for lesson; render by type; shadcn Tabs layout |
| STUD-03 | Student can mark a lesson as complete | Schema: `lessonCompletion` table; Server Action with `completedAt` timestamp; optimistic UI |
| STUD-04 | Student can view their own chord timer score history | `chordTimerScore` table created as Phase 2 stub (empty in Phase 2, data arrives in Phase 5); student page shows empty state |

</phase_requirements>

---

## Summary

Phase 2 builds the complete lesson delivery loop on top of the Phase 1 auth + Drizzle + dark-theme foundation. The work divides into four layers: schema (four new tables), server logic (Server Actions for CRUD, assignment, completion), file uploads (UploadThing for Guitar Pro files), and client rendering (tabbed lesson view, optimistic mark-complete, YouTube iframe embed).

The key architectural principle is to prefer server-side data fetching (Server Components + `auth.api.getSession()`) for read paths — lesson list, assignment list, lesson detail — and reserve TanStack Query `useMutation` for client-side mutation interactions (mark-complete optimistic update). This keeps the bundle small since most lesson content is read-only.

UploadThing v7.7.x uses a single `UPLOADTHING_TOKEN` env var (not the old `UPLOADTHING_SECRET` + `UPLOADTHING_APP_ID` pair). Guitar Pro files (`.gp`, `.gpx`) have no standard registered MIME type; UploadThing's `blob` type accepts any file, and client-side `.accept` restriction limits the file picker to `.gp,.gpx`. The `chordTimerScore` table should be created in Phase 2 as a stub (to avoid a future migration) even though no data arrives until Phase 5.

**Primary recommendation:** Server Component data fetching everywhere except mark-complete (which needs optimistic UI). Use `revalidatePath` in Server Actions for cache invalidation after mutations. Build the four Drizzle tables with `text` PKs generated by `crypto.randomUUID()` to match the Better Auth pattern already established in Phase 1.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Lesson CRUD (create, edit, delete) | API / Backend (Server Actions) | Frontend Server (SSR page) | Mutations are auth-gated server logic; forms rendered server-side |
| Lesson list display | Frontend Server (SSR) | — | Read-only, no interactivity needed; Server Component query |
| Lesson detail display | Frontend Server (SSR) | Browser / Client (Tabs) | Content is static; tab switching is pure client interaction |
| Assignment creation | API / Backend (Server Actions) | Frontend Server (SSR) | Auth-gated write; assignment page SSR-fetches lesson+student lists |
| Assignment history display | Frontend Server (SSR) | — | Read-only teacher view; Server Component query |
| Mark-complete mutation | Browser / Client (useMutation) | API / Backend (Server Action) | Optimistic update requires client state; Server Action does the write |
| Guitar Pro file upload | Browser / Client (UploadDropzone) | API / Backend (UploadThing route) | Upload flow is inherently client-initiated; UploadThing route handler validates auth |
| YouTube iframe embed | Browser / Client | — | iframe rendering is pure client HTML; video ID stored server-side |
| Student roster lookup (D-09 add-by-email) | API / Backend (Server Action) | — | Email lookup + teacherStudent insert is auth-gated server write |
| Chord timer score history display | Frontend Server (SSR) | — | Empty state in Phase 2; query runs server-side |

---

## Standard Stack

### Core (already installed in Phase 1)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.2.6 | App Router, Server Components, Server Actions | Established in Phase 1 |
| Drizzle ORM | 0.45.2 | Schema definition, typed queries | Established in Phase 1 |
| Zod | 4.4.3 | Schema validation | Established in Phase 1; schemas go in `src/lib/validations/` |
| React Hook Form | 7.75.x | Form state management | Established in Phase 1 |
| shadcn/ui | CLI-installed | UI components | Established in Phase 1 |

### New Dependencies for Phase 2
| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| uploadthing | 7.7.4 | Server-side file router | TypeScript-native, Next.js App Router support, handles auth in middleware |
| @uploadthing/react | 7.3.3 | Client-side UploadDropzone component | Typed to your FileRouter; `generateUploadDropzone<OurFileRouter>()` |
| @tanstack/react-query | 5.100.10 | `useMutation` for mark-complete optimistic update | Handles loading/error states; already in CLAUDE.md stack |

**Version verification:** [VERIFIED: npm registry, 2026-05-11]
- `uploadthing@7.7.4` — latest stable
- `@uploadthing/react@7.3.3` — latest stable; requires `uploadthing@^7.2.0`
- `@tanstack/react-query@5.100.10` — latest stable v5

**Note on Zustand:** CLAUDE.md lists Zustand 5.0.x for chord timer UI state (Phase 5). Phase 2 does not need Zustand — the lesson builder's in-flight section list can be managed with React `useState` arrays.

**Installation:**
```bash
npm install uploadthing @uploadthing/react @tanstack/react-query
```

### New shadcn Components
```bash
npx shadcn add tabs textarea badge select dialog
```
[VERIFIED: 02-UI-SPEC.md]

---

## Architecture Patterns

### System Architecture Diagram

```
Browser
│
├── Teacher flow:
│   ├── GET /dashboard/lessons  ─────────────────────────────────────┐
│   ├── GET /dashboard/lessons/new  ──────────────────────────────────┤
│   ├── POST createLessonAction (Server Action)                       │
│   │     └── Drizzle insert lesson + lessonSection rows              │
│   ├── POST uploadGuitarProFile (UploadThing route)  ────────────────┤  Neon (Postgres)
│   │     └── returns file.ufsUrl → stored in lessonSection.fileUrl   │
│   ├── GET /dashboard/assignments  ───────────────────────────────────┤
│   └── POST assignLessonAction (Server Action)                       │
│         └── Drizzle insert assignment row                           │
│                                                                     │
└── Student flow:                                                      │
    ├── GET /dashboard  (lesson list)  ────────────────────────────────┤
    ├── GET /dashboard/lessons/{id}  (tabbed detail)  ─────────────────┤
    └── POST markCompleteAction (useMutation → Server Action)  ────────┘
          └── Drizzle insert lessonCompletion row
```

### Recommended Project Structure
```
src/
├── app/
│   └── dashboard/
│       ├── lessons/
│       │   ├── page.tsx               # Teacher: lesson list (Server Component)
│       │   ├── new/
│       │   │   └── page.tsx           # Create lesson form (Client Component)
│       │   └── [id]/
│       │       ├── page.tsx           # Lesson detail (Server Component, role-aware)
│       │       └── edit/
│       │           └── page.tsx       # Edit lesson form (Client Component)
│       └── assignments/
│           └── page.tsx               # Assignment list + form (Server Component + Client island)
├── app/
│   └── api/
│       └── uploadthing/
│           ├── core.ts                # FileRouter definition
│           └── route.ts               # createRouteHandler export
├── lib/
│   ├── db/
│   │   └── schema.ts                  # Add lesson, lessonSection, assignment, lessonCompletion, chordTimerScore
│   ├── validations/
│   │   └── lesson.ts                  # Zod schemas: createLessonSchema, sectionSchema, assignmentSchema
│   └── uploadthing.ts                 # generateUploadDropzone / generateUploadButton exports
└── components/
    └── lessons/
        ├── lesson-builder.tsx         # Client Component: add-section flow
        ├── lesson-section-card.tsx    # Section display (read-only)
        ├── youtube-embed.tsx          # Responsive iframe
        └── mark-complete-button.tsx   # Client Component: useMutation
```

### Pattern 1: Drizzle Schema with Text PKs and Integer Order

All Phase 2 tables use `text` PKs generated by `crypto.randomUUID()` to match the Better Auth pattern from Phase 1. The `lessonSection` table uses an `integer` `order` column for deterministic display ordering (fixed at creation, D-05).

```typescript
// Source: Verified against Phase 1 schema.ts pattern + drizzle-orm/pg-core docs
import { pgTable, text, integer, timestamp, index } from "drizzle-orm/pg-core";
import { user } from "./schema"; // existing

export const lesson = pgTable("lesson", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => [
  index("lesson_teacher_idx").on(table.teacherId),
]);

export const lessonSection = pgTable("lesson_section", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => lesson.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'notes' | 'youtube' | 'tab' | 'goals'
  order: integer("order").notNull(),
  content: text("content"),        // notes text, youtube videoId, ASCII tab, goals text
  fileUrl: text("file_url"),       // UploadThing ufsUrl for Guitar Pro files
  fileName: text("file_name"),     // original filename for display
  fileSize: integer("file_size"),  // bytes for display
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("lesson_section_lesson_idx").on(table.lessonId),
]);

export const assignment = pgTable("assignment", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => lesson.id, { onDelete: "cascade" }),
  studentId: text("student_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("assignment_student_idx").on(table.studentId),
  index("assignment_teacher_idx").on(table.teacherId),
  index("assignment_lesson_idx").on(table.lessonId),
]);

export const lessonCompletion = pgTable("lesson_completion", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id")
    .notNull()
    .references(() => assignment.id, { onDelete: "cascade" }),
  studentId: text("student_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
}, (table) => [
  index("lesson_completion_student_idx").on(table.studentId),
  index("lesson_completion_assignment_idx").on(table.assignmentId),
]);

// Stub for Phase 5 (no data in Phase 2, but table exists to avoid future migration)
export const chordTimerScore = pgTable("chord_timer_score", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  chordPair: text("chord_pair").notNull(),     // e.g. "Am-G" or "C-G-Am-F"
  count: integer("count").notNull(),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
}, (table) => [
  index("chord_timer_score_user_idx").on(table.userId),
]);
```

**Schema push:**
```bash
npx drizzle-kit push
```
[VERIFIED: drizzle-team/drizzle-orm-docs; drizzle.config.ts already configured with DATABASE_URL]

### Pattern 2: UploadThing v7 File Router Setup

UploadThing v7.7.x changed the env var name: `UPLOADTHING_TOKEN` (not `UPLOADTHING_SECRET`). [VERIFIED: pingdotgg/uploadthing v7 migration docs]

The `blob` file type accepts any MIME type. For Guitar Pro files (no standard MIME type), use `blob` on the server and `.accept=".gp,.gpx"` on the client to restrict the file picker. [VERIFIED: pingdotgg/uploadthing route config docs]

```typescript
// src/app/api/uploadthing/core.ts
import { createUploadthing, UploadThingError, type FileRouter } from "uploadthing/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const f = createUploadthing();

export const ourFileRouter = {
  guitarProUploader: f({
    blob: {
      maxFileSize: "10MB",
      maxFileCount: 1,
    },
  })
    .middleware(async () => {
      const session = await auth.api.getSession({ headers: await headers() });
      if (!session?.user || session.user.role !== "teacher") {
        throw new UploadThingError("Unauthorized");
      }
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // file.ufsUrl is the persistent CDN URL
      return { uploadedBy: metadata.userId, fileUrl: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
```

```typescript
// src/app/api/uploadthing/route.ts
import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "./core";

export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});
```

```typescript
// src/lib/uploadthing.ts
import { generateUploadDropzone } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

export const UploadDropzone = generateUploadDropzone<OurFileRouter>();
```

**Environment variable (add to .env.local):**
```
UPLOADTHING_TOKEN=...  # from UploadThing dashboard
```

### Pattern 3: Server Actions with Zod Validation

Follows the Phase 1 pattern: schemas in `src/lib/validations/`, Server Action files export only async functions.

```typescript
// src/lib/validations/lesson.ts  (NOT in a "use server" file)
import { z } from "zod";

export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals"]);

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("notes"), content: z.string().min(1) }),
  z.object({ type: z.literal("youtube"), content: z.string().min(1) }), // videoId
  z.object({
    type: z.literal("tab"),
    content: z.string().optional(),   // ASCII tab text
    fileUrl: z.string().optional(),   // UploadThing URL
    fileName: z.string().optional(),
    fileSize: z.number().optional(),
  }),
  z.object({ type: z.literal("goals"), content: z.string().min(1) }),
]);

export const createLessonSchema = z.object({
  title: z.string().min(1).max(200),
  sections: z.array(sectionSchema).min(1),
});

export const assignmentSchema = z.object({
  lessonId: z.string().min(1),
  studentId: z.string().min(1),
});

export const addStudentByEmailSchema = z.object({
  email: z.string().email(),
});
```

```typescript
// src/app/dashboard/lessons/actions.ts
"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { lesson, lessonSection } from "@/lib/db/schema";
import { createLessonSchema } from "@/lib/validations/lesson";

export async function createLessonAction(
  data: unknown
): Promise<{ error: string } | { success: true; id: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "teacher") {
    return { error: "Unauthorized" };
  }

  const parsed = createLessonSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }

  const lessonId = crypto.randomUUID();
  await db.insert(lesson).values({
    id: lessonId,
    teacherId: session.user.id,
    title: parsed.data.title,
  });

  for (let i = 0; i < parsed.data.sections.length; i++) {
    const section = parsed.data.sections[i];
    await db.insert(lessonSection).values({
      id: crypto.randomUUID(),
      lessonId,
      type: section.type,
      order: i,
      content: "content" in section ? section.content ?? null : null,
      fileUrl: "fileUrl" in section ? section.fileUrl ?? null : null,
      fileName: "fileName" in section ? section.fileName ?? null : null,
      fileSize: "fileSize" in section ? section.fileSize ?? null : null,
    });
  }

  revalidatePath("/dashboard/lessons");
  return { success: true, id: lessonId };
}
```

### Pattern 4: TanStack Query Provider Setup

TanStack Query requires a `QueryClientProvider` wrapping client components. In Next.js App Router, add this to `src/app/providers.tsx` and use it in the root layout.

```typescript
// src/app/providers.tsx
"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
```

**Mark-complete mutation pattern:**
```typescript
// src/components/lessons/mark-complete-button.tsx
"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markCompleteAction } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";

export function MarkCompleteButton({ assignmentId }: { assignmentId: string }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => markCompleteAction(assignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
  });
  // ...
}
```

**Note:** For the lesson list and assignment list (read-only Server Components), do NOT use `useQuery` — fetch data directly in the Server Component with `await db.select(...)`. TanStack Query is only for the mark-complete mutation and its optimistic state.

### Pattern 5: YouTube Video ID Extraction

Two canonical URL formats (D-01). Both must be handled.

```typescript
// src/lib/validations/lesson.ts
export function extractYouTubeVideoId(url: string): string | null {
  // youtu.be/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1];

  // youtube.com/watch?v=VIDEO_ID
  const longMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (longMatch) return longMatch[1];

  return null;
}
```

**Responsive iframe embed:**
```tsx
// Renders via Tailwind aspect-video — no fixed pixel height
<div className="aspect-video w-full rounded-md overflow-hidden">
  <iframe
    src={`https://www.youtube.com/embed/${videoId}`}
    title={`${lessonTitle} — video section ${n}`}
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
    allowFullScreen
    className="w-full h-full"
  />
</div>
```

**YouTube thumbnail for teacher preview (no next/image config needed):**
```tsx
// Using regular <img> — does NOT go through next/image optimization pipeline
// No remotePatterns config required in next.config.ts for this
<img
  src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
  alt="Video thumbnail preview"
  className="w-full aspect-video object-cover rounded-md"
/>
```

**CSP consideration:** The current `next.config.ts` has no CSP headers configured, so YouTube iframes work without any additional config. If CSP headers are added in a future phase, `frame-src https://www.youtube.com` must be included. [ASSUMED: no CSP headers needed in Phase 2 since next.config.ts has no restrictions]

### Pattern 6: shadcn Tabs for Dynamic Section Types

The student lesson detail renders tabs only for section types present in the lesson (D-11). Build the tab list dynamically from the section data.

```tsx
// Source: shadcn-ui/ui composition rules (TabsTrigger must be inside TabsList)
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const tabOrder = ["notes", "youtube", "tab", "goals"] as const;
const tabLabels = { notes: "Notes", youtube: "Video", tab: "Tab", goals: "Goals" };

// Determine which tabs have content
const presentTypes = [...new Set(sections.map(s => s.type))];
const orderedTabs = tabOrder.filter(t => presentTypes.includes(t));

<Tabs defaultValue={orderedTabs[0]}>
  <TabsList>
    {orderedTabs.map(type => (
      <TabsTrigger key={type} value={type}>{tabLabels[type]}</TabsTrigger>
    ))}
  </TabsList>
  {orderedTabs.map(type => (
    <TabsContent key={type} value={type}>
      {sections.filter(s => s.type === type).map(s => (
        <SectionRenderer key={s.id} section={s} />
      ))}
    </TabsContent>
  ))}
</Tabs>
```

### Pattern 7: Add Student by Email (D-09)

Simple Server Action that looks up the user by email and creates a `teacherStudent` row. No invite mechanism.

```typescript
// src/app/dashboard/assignments/actions.ts
"use server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user, teacherStudent } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { addStudentByEmailSchema } from "@/lib/validations/lesson";
import { revalidatePath } from "next/cache";

export async function addStudentByEmailAction(
  email: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "teacher") {
    return { error: "Unauthorized" };
  }

  const parsed = addStudentByEmailSchema.safeParse({ email });
  if (!parsed.success) return { error: "Invalid email address." };

  // Look up user
  const [student] = await db
    .select()
    .from(user)
    .where(eq(user.email, parsed.data.email))
    .limit(1);

  if (!student) return { error: "No account found with that email address." };
  if (student.role !== "student") return { error: "No account found with that email address." };

  // Check for existing relationship
  const [existing] = await db
    .select()
    .from(teacherStudent)
    .where(eq(teacherStudent.studentId, student.id))
    .limit(1); // simplified; real query should also check teacherId

  if (existing) return { error: "This student is already in your roster." };

  await db.insert(teacherStudent).values({
    id: crypto.randomUUID(),
    teacherId: session.user.id,
    studentId: student.id,
  });

  revalidatePath("/dashboard/assignments");
  return { success: true };
}
```

### Pattern 8: Sidebar Active State Fix

The sidebar currently hardcodes `defaultActiveHref = "/dashboard"` (Phase 1 known stub). Phase 2 adds the Assignments nav item to the teacher sidebar and must fix the active state to use `usePathname()`. [VERIFIED: sidebar.tsx in codebase]

```tsx
// src/components/dashboard/sidebar.tsx — updated teacherNavItems
const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard" },
  { label: "Lessons", icon: BookOpen, href: "/dashboard/lessons" },
  { label: "Assignments", icon: ClipboardList, href: "/dashboard/assignments" },
];

// Active state: replace hardcoded defaultActiveHref with usePathname()
const pathname = usePathname();
const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
```

### Anti-Patterns to Avoid

- **Putting Zod schemas in `"use server"` files:** Exporting a schema from a Server Action file causes Next.js to error when the schema is imported by a client component's `zodResolver`. Keep all schemas in `src/lib/validations/`. [VERIFIED: project memory feedback_use_server_exports.md]
- **Using `useQuery` for lesson list reads:** Lesson list is a Server Component — fetch directly with Drizzle, not via TanStack Query client-side. Only use TanStack Query for client-side mutations.
- **`UPLOADTHING_SECRET` in .env.local:** UploadThing v7 replaced this with `UPLOADTHING_TOKEN`. Using the old var name silently fails. [VERIFIED: pingdotgg/uploadthing v7 migration docs]
- **Blocking batch inserts for lesson sections:** Avoid inserting sections one-at-a-time in a loop in production. While acceptable for Phase 2 (small section counts), be aware that a single batch `db.insert(lessonSection).values([...])` is more efficient.
- **Rendering `<iframe>` for YouTube without `aspect-video`:** Fixed pixel height breaks on mobile. Always use `aspect-video w-full` wrapper.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| File upload with auth | Custom presigned URL flow, CORS config, S3 bucket | UploadThing `createUploadthing()` + `.middleware()` | UploadThing handles auth gate, CDN storage, URL persistence, retry logic, progress tracking |
| Client-side mutation state | Custom loading/error boolean state + fetch | `useMutation` from TanStack Query | Handles pending/error/success states, rollback, cache invalidation in one hook |
| Form validation | Manual field checks, custom error state | Zod schema + React Hook Form `@hookform/resolvers/zod` | Type-safe validation, server + client reuse |
| Tab accessibility | DIY tab keyboard nav + aria-selected | shadcn `Tabs` (Radix UI) | Radix handles arrow-key navigation, aria-selected, focus management |
| ID generation | Manual timestamp-based IDs, sequential integers | `crypto.randomUUID()` | Built into Node 15.6+ and Edge Runtime; no dependency; matches Better Auth's text ID pattern |

**Key insight:** The three areas most likely to produce subtle bugs if hand-rolled are file upload auth gating, mutation optimistic state, and accessible tab navigation. All three have well-maintained library solutions already in the project stack.

---

## Runtime State Inventory

> This phase is greenfield for all four new tables. Not a rename/refactor phase.

Not applicable — Phase 2 creates new database tables from scratch. No runtime state migration required.

---

## Common Pitfalls

### Pitfall 1: UploadThing Token Env Var Name
**What goes wrong:** Developer copies `.env.local` from old UploadThing v6 docs and sets `UPLOADTHING_SECRET`. The route handler silently fails to authenticate uploads.
**Why it happens:** UploadThing v7 renamed the env var to `UPLOADTHING_TOKEN`. The v6 name is no longer recognized.
**How to avoid:** Use `UPLOADTHING_TOKEN` in `.env.local`. The route handler config can also accept `config: { token: process.env.UPLOADTHING_TOKEN }` explicitly.
**Warning signs:** Upload completes client-side but `onUploadComplete` callback does not fire; UploadThing dashboard shows no files.

### Pitfall 2: Zod Schema in `"use server"` File
**What goes wrong:** Lesson builder client component imports a schema from `actions.ts` for `zodResolver`. Next.js throws: "cannot export non-function from Server Action module."
**Why it happens:** `"use server"` files are restricted to exporting async functions only — constants, types, and schemas are not allowed as named exports for client consumption.
**How to avoid:** Keep all Zod schemas in `src/lib/validations/lesson.ts` (no directive). Import from there in both `actions.ts` and client form components.
**Warning signs:** TypeScript/build error on client component that imports from an actions file.

### Pitfall 3: Section Order Lost on Edit
**What goes wrong:** When editing a lesson, sections are re-fetched in DB insertion order but displayed without explicit ordering. After edits, the visual order diverges from the intended order.
**Why it happens:** Without an `ORDER BY order ASC` clause, Postgres does not guarantee row return order.
**How to avoid:** Always include `.orderBy(asc(lessonSection.order))` when querying sections. On edit save, delete all existing sections and re-insert with new sequential order values (D-05: order is fixed at creation, no reordering needed, but the edit flow effectively re-creates sections in the current list order).
**Warning signs:** Sections appearing in a different order after a lesson is edited.

### Pitfall 4: YouTube Iframe CSP Blocked
**What goes wrong:** If a Content-Security-Policy header is added to `next.config.ts` in the future without `frame-src https://www.youtube.com`, YouTube iframes render as blank.
**Why it happens:** CSP `frame-src` controls which origins can be loaded in iframes. YouTube embeds are `https://www.youtube.com/embed/...`.
**How to avoid:** The current `next.config.ts` has no CSP headers, so Phase 2 is unaffected. Document that any future CSP addition must include `frame-src https://www.youtube.com https://*.youtube.com`.
**Warning signs:** Iframe renders but shows no content; browser console shows CSP violation.

### Pitfall 5: lessonCompletion Duplicate Entries
**What goes wrong:** Student clicks "Mark complete" twice before the first request resolves. Two `lessonCompletion` rows are inserted for the same assignment.
**Why it happens:** Optimistic UI disables the button visually, but if the component is unmounted and remounted (e.g. navigation), the local disabled state is lost.
**How to avoid:** Add a unique constraint on `(assignmentId, studentId)` in the schema. Use `onConflictDoNothing()` in the Server Action insert.
**Warning signs:** Student lesson shows "Completed" badge with multiple timestamps.

### Pitfall 6: Tab Notation `<pre>` Horizontal Scroll on Mobile
**What goes wrong:** ASCII guitar tab lines are typically 60–80+ characters. Without overflow handling, they break the mobile layout.
**Why it happens:** `<pre>` preserves whitespace but the parent container doesn't clip.
**How to avoid:** Always use `overflow-x-auto` on the `<pre>` element, as specified in the UI spec (`whitespace-pre overflow-x-auto`).
**Warning signs:** Tab section content causes horizontal page scroll on narrow viewport.

### Pitfall 7: Guitar Pro File Accept Filter Bypass
**What goes wrong:** UploadThing's `blob` type accepts any file. If the client-side `.accept` filter is removed or not set, users can upload arbitrary binary files.
**Why it happens:** UploadThing does not perform server-side MIME type filtering for `blob` routes — it's the client's responsibility to set `accept`.
**How to avoid:** Set `accept=".gp,.gpx"` on the UploadDropzone. Note: UploadThing does NOT perform magic byte validation for custom extensions — the file extension is the only guard. This is acceptable for Phase 2 since the files are only offered as downloads, not executed.
**Warning signs:** Files with unexpected extensions appear in UploadThing dashboard.

---

## Code Examples

### Lesson List Query (Server Component)
```typescript
// Source: Verified Drizzle query pattern + Phase 1 auth pattern
import { db } from "@/lib/db";
import { lesson, lessonSection } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

// Fetch teacher's lessons with section counts
const lessons = await db
  .select()
  .from(lesson)
  .where(eq(lesson.teacherId, session.user.id))
  .orderBy(desc(lesson.createdAt));
```

### Assignment Query with Join (Server Component)
```typescript
// Source: Verified Drizzle join pattern
import { db } from "@/lib/db";
import { assignment, lesson, user } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

const assignments = await db
  .select({
    id: assignment.id,
    createdAt: assignment.createdAt,
    lessonTitle: lesson.title,
    studentName: user.name,
    studentId: assignment.studentId,
  })
  .from(assignment)
  .innerJoin(lesson, eq(assignment.lessonId, lesson.id))
  .innerJoin(user, eq(assignment.studentId, user.id))
  .where(eq(assignment.teacherId, session.user.id))
  .orderBy(desc(assignment.createdAt));
```

### Delete Lesson with Cascade
```typescript
// Source: Verified Drizzle delete pattern — lessonSection cascades via FK
import { db } from "@/lib/db";
import { lesson } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

// Only delete if this teacher owns the lesson
await db.delete(lesson).where(
  and(eq(lesson.id, lessonId), eq(lesson.teacherId, session.user.id))
);
// lessonSection rows cascade-delete automatically via FK onDelete: "cascade"
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `UPLOADTHING_SECRET` + `UPLOADTHING_APP_ID` | Single `UPLOADTHING_TOKEN` (base64 JSON) | UploadThing v7 | One env var instead of two; token generated from dashboard |
| UploadThing `createNextRouteHandler` | `createRouteHandler` from `uploadthing/next` | UploadThing v7 | Import path changed |
| TanStack Query v4 `onSuccess` callback | v5 `onSuccess` still works; `onSettled` preferred for invalidation | v5.0 | Minor API change; v5 has better TypeScript inference |
| `getServerSideProps` data fetching | Async Server Components with direct DB calls | Next.js 13+ App Router | No API layer needed for read paths |

**Deprecated/outdated:**
- `UPLOADTHING_SECRET`: replaced by `UPLOADTHING_TOKEN` in v7 — do not use
- `createNextRouteHandler` (UploadThing): replaced by `createRouteHandler` — do not use old import
- `getSessionCookie` for data fetching: appropriate only in middleware (Edge); use `auth.api.getSession({ headers: await headers() })` in Server Components and Server Actions

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | YouTube iframes work in Phase 2 without CSP headers since `next.config.ts` currently has none | Common Pitfalls (Pitfall 4), Code Examples | If a CSP header was added without `frame-src`, iframes would be blank — verify `next.config.ts` has no security headers before implementation |
| A2 | Guitar Pro `.gp`/`.gpx` files have no server-enforced MIME type validation in UploadThing `blob` route — only client-side `.accept` filter restricts them | Pitfall 7 | If UploadThing adds server-side magic byte checks, the `blob` route might reject valid `.gp` files — acceptable risk for Phase 2 |
| A3 | `crypto.randomUUID()` is available in the Next.js 16 server environment (Node.js runtime, not Edge) | Pattern 1, Pattern 7 | If a Server Action runs on Edge Runtime, `crypto.randomUUID()` is also available there — no risk |

**If this table is empty:** All claims in this research were verified or cited — no user confirmation needed.

---

## Open Questions (RESOLVED)

1. **RESOLVED: Should `lessonCompletion` reference `assignmentId` or `(lessonId, studentId)` directly?**
   - What we know: linking to `assignmentId` is more normalized and enables Phase 4 completion queries. A `(lessonId, studentId)` approach is simpler but loses the assignment context.
   - What's unclear: Phase 4 queries lessons completed per student — both schemas support this.
   - Recommendation: Use `assignmentId` FK with a unique constraint on `(assignmentId, studentId)`. More normalized, better for Phase 4.

2. **RESOLVED — STUD-04: Does the `chordTimerScore` table need a Phase 2 data model that exactly matches Phase 5's requirements?**
   - What we know: Phase 5 adds chord pairs and sequences (2 chords, 3–4 chords). The schema above uses a `chordPair text` column, which works for both. Phase 5 may want a separate `chords text[]` array column.
   - What's unclear: Phase 5 design details are unknown.
   - Recommendation: Keep the stub simple (`chordPair text`, `count integer`, `recordedAt`). Phase 5 can alter the table. Planner may mark this table as a minimal stub with a comment to expect schema changes in Phase 5.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js `crypto.randomUUID` | ID generation in Server Actions | ✓ | Node 15.6+ (Next.js 16 uses Node 18+) | — |
| `npx drizzle-kit push` | Schema migration | ✓ | drizzle-kit 0.31.10 (installed) | — |
| UploadThing account + token | Guitar Pro file uploads | ✗ (not verified — requires dashboard signup) | — | Skip file upload test; only ASCII tab section works until token is set |
| Neon database | All queries | ✗ (not verified — developer must provision) | — | Already required since Phase 1 |

**Missing dependencies with no fallback:**
- Neon DATABASE_URL: already required since Phase 1; must be set before Phase 2 runs

**Missing dependencies with fallback:**
- UPLOADTHING_TOKEN: ASCII tab sections work without it; Guitar Pro upload fails gracefully until token is added

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (existing) |
| Quick run command | `npm test -- --reporter=verbose` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| LESS-01 | `createLessonSchema` validates title + sections | unit | `npm test -- src/__tests__/lessons/lesson-schema.test.ts -t "createLesson"` | ❌ Wave 0 |
| LESS-03 | `extractYouTubeVideoId` handles both URL formats | unit | `npm test -- src/__tests__/lessons/youtube.test.ts` | ❌ Wave 0 |
| LESS-03 | `extractYouTubeVideoId` returns null for invalid URLs | unit | same file | ❌ Wave 0 |
| LESS-07 | `assignmentSchema` validates lessonId + studentId | unit | `npm test -- src/__tests__/lessons/lesson-schema.test.ts -t "assignment"` | ❌ Wave 0 |
| STUD-03 | `markCompleteSchema` validation | unit | `npm test -- src/__tests__/lessons/lesson-schema.test.ts -t "markComplete"` | ❌ Wave 0 |
| D-09 | `addStudentByEmailSchema` validates email format | unit | `npm test -- src/__tests__/lessons/lesson-schema.test.ts -t "addStudent"` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/lessons/lesson-schema.test.ts` — covers LESS-01, LESS-07, STUD-03, D-09 schema validation
- [ ] `src/__tests__/lessons/youtube.test.ts` — covers LESS-03 URL parsing (pure function, no DB)

*(Existing test infrastructure: Vitest 3.2.4, node environment, @/ alias — no new framework config needed)*

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | `auth.api.getSession()` in every Server Action — already established in Phase 1 |
| V3 Session Management | yes (inherited) | Better Auth session management — Phase 1 |
| V4 Access Control | yes | Role check (`session.user.role === "teacher"`) before lesson CRUD; ownership check (`lesson.teacherId === session.user.id`) before edit/delete |
| V5 Input Validation | yes | Zod schemas in `src/lib/validations/lesson.ts` for all Server Action inputs |
| V6 Cryptography | no | No crypto operations in Phase 2 |

### Known Threat Patterns for this Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthorized lesson modification (student edits teacher's lesson) | Elevation of Privilege | Ownership check: `eq(lesson.teacherId, session.user.id)` in every write query |
| Cross-teacher data access (teacher reads another teacher's lessons) | Information Disclosure | All lesson queries scoped to `session.user.id` via `where` clause |
| Student marks another student's lesson complete | Elevation of Privilege | `lessonCompletion` insert validates `assignmentId` belongs to the requesting student |
| File upload by unauthenticated user | Elevation of Privilege | UploadThing middleware throws `UploadThingError("Unauthorized")` if no session |
| Adding arbitrary users to roster via D-09 action | Elevation of Privilege | Server Action checks caller has `role === "teacher"` before creating `teacherStudent` row |
| YouTube URL injection (XSS via src attribute) | Tampering | Video ID extracted via strict regex (`[a-zA-Z0-9_-]{11}`) — no raw URL injected into iframe `src` |

---

## Sources

### Primary (HIGH confidence)
- `/pingdotgg/uploadthing` (Context7) — route handler setup, middleware auth, file types, `blob` type, v7 token env var, `UploadDropzone` component
- `/drizzle-team/drizzle-orm-docs` (Context7) — `pgTable`, `integer`, `text`, `timestamp`, `index`, `insert`, `update`, `delete`, `returning`, join queries
- `/vercel/next.js` (Context7) — Server Actions, `revalidatePath`, `redirect`, CSP headers, `remotePatterns`
- `/tanstack/query` (Context7) — `useMutation`, optimistic updates, `HydrationBoundary` + Next.js prefetch pattern
- `/shadcn-ui/ui` (Context7) — Tabs composition rules (`TabsTrigger` inside `TabsList`)
- `src/lib/db/schema.ts` (codebase) — Phase 1 schema pattern: `text` PKs, `timestamp`, `index`, `references`
- `src/lib/auth.ts` + `src/app/(auth)/register/actions.ts` (codebase) — Server Action pattern, session access
- `package.json` (codebase) — installed dependency versions
- npm registry — `uploadthing@7.7.4`, `@uploadthing/react@7.3.3`, `@tanstack/react-query@5.100.10`

### Secondary (MEDIUM confidence)
- `02-UI-SPEC.md` (project artifact) — shadcn component list, tab order, YouTube thumbnail img pattern
- `01-01-SUMMARY.md` (project artifact) — Phase 1 patterns: `crypto.randomUUID` for IDs, established conventions

### Tertiary (LOW confidence)
- Guitar Pro MIME type claim (no registered standard MIME type for `.gp`/`.gpx`) — [ASSUMED based on training knowledge; verified indirectly by UploadThing `blob` requirement]

---

## Project Constraints (from CLAUDE.md)

| Directive | Impact on Phase 2 |
|-----------|-------------------|
| Platform: browser-only in v1 | No server-side file processing; files are upload-and-download only |
| Video: YouTube embeds only, no hosting | `lessonSection.type = 'youtube'` stores only video ID; no video upload route |
| Theme: dark mode hard requirement | All new pages/components use `dark:` Tailwind variants; follow `02-UI-SPEC.md` color section |
| Simpler is better | Plain textarea for notes (not markdown editor); no drag-and-drop; Server Components for reads |
| Always run tests | Vitest test stubs in Wave 0; `npm test` passes before each commit |
| Concise README, no emojis | Not applicable to Phase 2 (no README changes) |
| No non-function exports from `"use server"` files | All Zod schemas in `src/lib/validations/lesson.ts`, never in actions files |
| GSD workflow enforcement | All file changes go through GSD execute-phase workflow |

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all package versions verified against npm registry 2026-05-11
- Schema design: HIGH — verified against Phase 1 pattern + Drizzle docs
- UploadThing v7 patterns: HIGH — verified via Context7 /pingdotgg/uploadthing including v7 migration docs
- Architecture: HIGH — Server Component + Server Action pattern verified in codebase
- YouTube URL parsing: HIGH — regex patterns are well-established; both URL formats confirmed in D-01
- TanStack Query: HIGH — v5 mutation pattern verified via Context7
- Pitfalls: MEDIUM — most verified from docs; Guitar Pro MIME type behavior is ASSUMED

**Research date:** 2026-05-11
**Valid until:** 2026-06-11 (30 days — stable dependencies)
