# Phase 2: Lesson Content and Delivery Slice - Pattern Map

**Mapped:** 2026-05-11
**Files analyzed:** 22 new/modified files
**Analogs found:** 19 / 22

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/lib/db/schema.ts` (modify) | model | CRUD | `src/lib/db/schema.ts` (existing) | exact |
| `src/lib/validations/lesson.ts` | utility | transform | `src/lib/validations/auth.ts` | exact |
| `src/app/dashboard/lessons/actions.ts` | service | CRUD | `src/app/(auth)/register/actions.ts` | exact |
| `src/app/dashboard/assignments/actions.ts` | service | CRUD | `src/app/(auth)/auth/role-select/actions.ts` | exact |
| `src/app/api/uploadthing/core.ts` | middleware | file-I/O | `src/app/api/auth/[...all]/route.ts` | role-match |
| `src/app/api/uploadthing/route.ts` | config | request-response | `src/app/api/auth/[...all]/route.ts` | role-match |
| `src/lib/uploadthing.ts` | utility | file-I/O | `src/lib/auth-client.ts` | role-match |
| `src/app/providers.tsx` | provider | event-driven | `src/app/layout.tsx` | role-match |
| `src/app/dashboard/lessons/page.tsx` | component | CRUD | `src/app/dashboard/page.tsx` | exact |
| `src/app/dashboard/lessons/new/page.tsx` | component | CRUD | `src/app/(auth)/register/page.tsx` | role-match |
| `src/app/dashboard/lessons/[id]/page.tsx` | component | CRUD | `src/app/dashboard/page.tsx` | exact |
| `src/app/dashboard/lessons/[id]/edit/page.tsx` | component | CRUD | `src/app/(auth)/register/page.tsx` | role-match |
| `src/app/dashboard/assignments/page.tsx` | component | CRUD | `src/app/dashboard/page.tsx` | exact |
| `src/components/lessons/lesson-builder.tsx` | component | CRUD | `src/components/auth/register-form.tsx` | role-match |
| `src/components/lessons/lesson-section-card.tsx` | component | request-response | `src/components/dashboard/empty-state.tsx` | partial |
| `src/components/lessons/youtube-embed.tsx` | component | request-response | `src/components/dashboard/empty-state.tsx` | partial |
| `src/components/lessons/mark-complete-button.tsx` | component | event-driven | `src/components/auth/role-select-form.tsx` | role-match |
| `src/components/dashboard/sidebar.tsx` (modify) | component | request-response | `src/components/dashboard/sidebar.tsx` (existing) | exact |
| `src/__tests__/lessons/lesson-schema.test.ts` | test | — | `src/__tests__/auth/register.test.ts` | exact |
| `src/__tests__/lessons/youtube.test.ts` | test | — | `src/__tests__/auth/register.test.ts` | exact |
| `src/app/layout.tsx` (modify) | provider | request-response | `src/app/layout.tsx` (existing) | exact |
| `src/app/dashboard/page.tsx` (modify) | component | CRUD | `src/app/dashboard/page.tsx` (existing) | exact |

---

## Pattern Assignments

### `src/lib/db/schema.ts` (modify — add 5 new tables)

**Analog:** `src/lib/db/schema.ts` (existing, lines 1–97)

**Imports pattern** (lines 1–1):
```typescript
import { pgTable, text, boolean, timestamp, index } from "drizzle-orm/pg-core";
// Phase 2 adds: integer
import { pgTable, text, boolean, integer, timestamp, index } from "drizzle-orm/pg-core";
```

**Core table pattern** (lines 85–97 — teacherStudent as closest FK+index reference):
```typescript
export const teacherStudent = pgTable("teacher_student", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  studentId: text("student_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("ts_teacher_idx").on(table.teacherId),
  index("ts_student_idx").on(table.studentId),
]);
```

**Key conventions to copy:**
- `text("id").primaryKey()` — no `.notNull()` on PK (Better Auth convention, already in use)
- `.$onUpdate(() => new Date())` — used on `updatedAt` fields (lines 13–16 for `user`)
- Multi-column index callbacks use array syntax: `(table) => [index(...), index(...)]`
- All IDs are `text`, generated at call-site via `crypto.randomUUID()`

---

### `src/lib/validations/lesson.ts` (new)

**Analog:** `src/lib/validations/auth.ts` (lines 1–32)

**Imports pattern** (lines 1–1):
```typescript
import { z } from "zod";
```

**Core schema pattern** (lines 3–28):
```typescript
export const registerSchema = z.object({
  name: z.string().min(1, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["teacher", "student"], {
    error: "Select a role to continue.",
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
```

**Pattern to copy:**
- Export both the schema constant and the inferred `type` as a named export
- Keep this file free of any `"use server"` or `"use client"` directive — it is a plain module
- Use descriptive inline error messages on `.min()`, `.email()`, `.enum()` calls

---

### `src/app/dashboard/lessons/actions.ts` (new)

**Analog:** `src/app/(auth)/register/actions.ts` (lines 1–45)

**Full file pattern** (lines 1–45):
```typescript
"use server";

import { auth } from "@/lib/auth";
import { registerSchema } from "@/lib/validations/auth";
// Phase 2 imports: headers, revalidatePath, redirect, db, schema tables, lesson schema

export async function registerAction(formData: FormData): Promise<{ error: string } | { success: true }> {
  const parsed = registerSchema.safeParse({ ... });

  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { error: firstError?.message ?? "Invalid form data" };
  }

  try {
    // ... service call
    return { success: true };
  } catch (err: unknown) {
    // narrow error type before accessing properties
    if (err && typeof err === "object" && "body" in err) { ... }
    return { error: "Something went wrong. Please try again." };
  }
}
```

**Additional pattern from `src/app/(auth)/auth/role-select/actions.ts`** (lines 1–26) for session-gated DB writes:
```typescript
"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export async function setRoleAction(role: string) {
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) {
    return { error: "Invalid role" };
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  await db.update(user).set({ role: parsed.data }).where(eq(user.id, session.user.id));
  redirect("/dashboard");
}
```

**Key conventions:**
- `"use server"` directive always on line 1
- Export ONLY `async function` — no schemas, no types, no constants
- Session check: `auth.api.getSession({ headers: await headers() })` (headers must be awaited)
- Return union type `{ error: string } | { success: true }` — never throw to the client
- `revalidatePath("/dashboard/lessons")` after successful mutations
- Parse input with Zod before touching the DB — reject with `{ error: firstIssue.message }` if invalid

---

### `src/app/dashboard/assignments/actions.ts` (new)

**Analog:** `src/app/(auth)/auth/role-select/actions.ts` (lines 1–26) — same session-gated DB write pattern.

**Additional conventions for ownership-scoped queries:**
- Use `and(eq(table.id, id), eq(table.ownerId, session.user.id))` in every write query to prevent cross-user mutation
- Role guard: `if (session.user.role !== "teacher") return { error: "Unauthorized" }`
- Add `onConflictDoNothing()` to `lessonCompletion` insert to prevent duplicate rows (Pitfall 5)

---

### `src/app/api/uploadthing/core.ts` (new)

**Analog:** `src/app/api/auth/[...all]/route.ts` (route handler pattern — no direct analog for UploadThing in codebase)

**Pattern from RESEARCH.md** (Pattern 2, verified against UploadThing v7 docs):
```typescript
import { createUploadthing, UploadThingError, type FileRouter } from "uploadthing/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const f = createUploadthing();

export const ourFileRouter = {
  guitarProUploader: f({ blob: { maxFileSize: "10MB", maxFileCount: 1 } })
    .middleware(async () => {
      const session = await auth.api.getSession({ headers: await headers() });
      if (!session?.user || session.user.role !== "teacher") {
        throw new UploadThingError("Unauthorized");
      }
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return { uploadedBy: metadata.userId, fileUrl: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
```

**Key conventions:**
- Session access pattern: identical to Server Actions — `auth.api.getSession({ headers: await headers() })`
- Role guard throws `UploadThingError("Unauthorized")` (not returns) — UploadThing middleware uses throw, not return
- Env var is `UPLOADTHING_TOKEN` (v7), NOT `UPLOADTHING_SECRET` (v6)
- Use `file.ufsUrl` for the persistent CDN URL in `onUploadComplete`

---

### `src/app/api/uploadthing/route.ts` (new)

**Analog:** `src/app/api/auth/[...all]/route.ts`

**Pattern** (entire file is 3 lines):
```typescript
import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "./core";

export const { GET, POST } = createRouteHandler({ router: ourFileRouter });
```

---

### `src/lib/uploadthing.ts` (new)

**Analog:** `src/lib/auth-client.ts` (client-side export file pattern)

**Pattern from `src/lib/auth-client.ts`** — a plain module that exports typed client utilities:
```typescript
import { generateUploadDropzone } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

export const UploadDropzone = generateUploadDropzone<OurFileRouter>();
```

---

### `src/app/providers.tsx` (new)

**Analog:** `src/app/layout.tsx` (root layout — wraps children in providers)

**Pattern from `src/app/layout.tsx`** (root provider wrapping):
- `"use client"` directive at top
- Wrap `{children}` in provider components
- Keep it stateless — instantiate `QueryClient` via `useState` to avoid sharing across requests

---

### `src/app/dashboard/lessons/page.tsx` (new — Teacher lesson list, Server Component)

**Analog:** `src/app/dashboard/page.tsx` (lines 1–91)

**Full page pattern** (lines 1–91):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { EmptyState } from "@/components/dashboard/empty-state";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  // ... role-aware content
  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">...</h1>
      <section className="mt-8">
        <h2 className="text-xl font-semibold text-foreground">...</h2>
        <div className="mt-4">
          <EmptyState icon={...} heading="..." body="..." />
        </div>
      </section>
    </div>
  );
}
```

**Key conventions:**
- No `"use client"` — Server Component (async function, no directive)
- Session fetched at top of component body with `await auth.api.getSession({ headers: await headers() })`
- Redirect to `/login` if no session
- `EmptyState` component for zero-data states
- Heading hierarchy: `h1` for page title, `h2` for section titles
- Tailwind: `text-2xl font-semibold text-foreground`, `mt-8`, `mt-4`
- DB queries done directly with `await db.select(...)` — no TanStack Query for reads

---

### `src/app/dashboard/lessons/[id]/page.tsx` (new — Lesson detail, Server Component)

**Analog:** `src/app/dashboard/page.tsx` (lines 1–91)

Same Server Component session pattern as lessons/page.tsx above. Role-aware rendering: teachers see the full lesson management view, students see the tabbed reading view. Dynamic segment `[id]` requires `params` prop typed as `{ params: Promise<{ id: string }> }` in Next.js 15+ App Router (params are async).

---

### `src/app/dashboard/lessons/new/page.tsx` and `src/app/dashboard/lessons/[id]/edit/page.tsx` (new)

**Analog:** `src/app/(auth)/register/page.tsx` (thin page wrapper that renders a Client Component form)

**Pattern from register/page.tsx** (page is a minimal Server Component shell):
```typescript
// Thin page that just renders the Client Component form
// Session check happens in dashboard layout (already protects /dashboard)
export default function NewLessonPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">Create lesson</h1>
      <LessonBuilder />
    </div>
  );
}
```

---

### `src/app/dashboard/assignments/page.tsx` (new — Teacher assignment list + form, Server Component)

**Analog:** `src/app/dashboard/page.tsx` (lines 1–91)

Same Server Component session + DB query pattern. Fetch assignment rows with a Drizzle join; render read-only list server-side. The "Assign to student" form and "Add student by email" form are Client Component islands rendered inside this page.

---

### `src/components/lessons/lesson-builder.tsx` (new — Client Component, add-section flow)

**Analog:** `src/components/auth/register-form.tsx` (lines 1–200)

**Imports pattern** (lines 1–18):
```typescript
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createLessonSchema, type CreateLessonInput } from "@/lib/validations/lesson";
import { createLessonAction } from "@/app/dashboard/lessons/actions";
```

**Form pattern** (lines 20–54 of register-form.tsx):
```typescript
export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(data: RegisterInput) {
    setServerError(null);
    const result = await registerAction(...);

    if ("error" in result) {
      setServerError(result.error);
      return;
    }

    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      ...
    </form>
  );
}
```

**Error display pattern** (lines 162–168):
```typescript
{serverError && (
  <p className="text-sm text-destructive" role="alert">
    {serverError}
  </p>
)}
```

**Loading state pattern** (lines 170–179):
```typescript
<Button type="submit" disabled={isSubmitting} className="w-full">
  {isSubmitting ? (
    <>
      <Loader2 size={16} className="animate-spin mr-2" />
      Creating account...
    </>
  ) : (
    "Create account"
  )}
</Button>
```

**Field error pattern** (lines 59–73):
```typescript
<div className="flex flex-col gap-1.5">
  <Label htmlFor="name">Full name</Label>
  <Input
    id="name"
    aria-invalid={!!errors.name}
    aria-describedby={errors.name ? "name-error" : undefined}
    {...register("name")}
  />
  {errors.name && (
    <p id="name-error" className="text-xs text-destructive">
      {errors.name.message}
    </p>
  )}
</div>
```

**Key conventions for lesson-builder.tsx specifically:**
- Section list managed with `useState<SectionDraft[]>([])` — not React Hook Form array fields
- `useTransition` or `isSubmitting` from RHF for the final submit loading state
- Derive `disabled={isSubmitting}` on the submit button from RHF `formState`

---

### `src/components/lessons/mark-complete-button.tsx` (new — Client Component, useMutation)

**Analog:** `src/components/auth/role-select-form.tsx` (lines 1–100) — client component with `useTransition`/pending state calling a Server Action

**Pattern from role-select-form.tsx** (lines 12–27):
```typescript
"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setRoleAction } from "@/app/(auth)/auth/role-select/actions";

export function RoleSelectForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    setServerError(null);
    startTransition(async () => {
      const result = await setRoleAction(selectedRole);
      if (result && "error" in result) {
        setServerError(result.error);
      }
    });
  }

  return (
    <Button
      type="button"
      disabled={selectedRole === null || isPending}
      onClick={handleSubmit}
    >
      {isPending ? (
        <>
          <Loader2 size={16} className="animate-spin mr-2" />
          Confirming...
        </>
      ) : (
        "Confirm role"
      )}
    </Button>
  );
}
```

**For mark-complete-button.tsx:** use `useMutation` from TanStack Query instead of `useTransition` to get optimistic state and `queryClient.invalidateQueries`. The `Loader2` spinner and `disabled` prop pattern is identical to role-select-form.tsx.

---

### `src/components/lessons/lesson-section-card.tsx` (new — display component)

**Analog:** `src/components/dashboard/empty-state.tsx` (lines 1–17) — simple presentational component with typed props

**Pattern from empty-state.tsx** (lines 1–17):
```typescript
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  heading: string;
  body: string;
}

export function EmptyState({ icon: Icon, heading, body }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border py-12 text-center">
      <Icon className="h-8 w-8 text-muted-foreground" />
      ...
    </div>
  );
}
```

**Key conventions:**
- No directive (no `"use client"`) — pure display with typed props
- Interface defined inline above the component
- Named export (not default export)
- Tailwind dark-compatible tokens: `border-border`, `text-muted-foreground`, `text-foreground`

---

### `src/components/lessons/youtube-embed.tsx` (new — display component)

**Analog:** `src/components/dashboard/empty-state.tsx` (same simple presentational pattern)

No `"use client"` needed — iframe renders fine in Server Components. Props: `{ videoId: string; title?: string }`. Use `aspect-video w-full rounded-md overflow-hidden` wrapper div.

---

### `src/components/dashboard/sidebar.tsx` (modify — add Assignments nav, fix active state)

**Analog:** `src/components/dashboard/sidebar.tsx` (existing, lines 1–97)

**Current nav items to replace** (lines 17–26):
```typescript
// EXISTING — replace these two arrays:
const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard" },
  { label: "Lessons", icon: BookOpen, href: "/dashboard/lessons" },
  { label: "Resources", icon: Library, href: "/dashboard/resources" },
];

const studentNavItems = [
  { label: "My Lessons", icon: BookOpen, href: "/dashboard" },
  { label: "Resources", icon: Library, href: "/dashboard/resources" },
];
```

**Active state to fix** (line 31 and lines 49–52):
```typescript
// EXISTING (hardcoded — wrong):
const defaultActiveHref = "/dashboard";
// ...
const isActive = item.href === defaultActiveHref;

// REPLACE WITH:
// Add: import { usePathname } from "next/navigation";
const pathname = usePathname();
const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
```

**Import to add** (line 3):
```typescript
import { usePathname } from "next/navigation";
```

---

### `src/__tests__/lessons/lesson-schema.test.ts` (new)

**Analog:** `src/__tests__/auth/register.test.ts` (lines 1–77)

**Full test file pattern** (lines 1–77):
```typescript
import { describe, it, expect } from "vitest";
import { z } from "zod";

// Test the Zod schema in isolation — import schema directly from validations/
// (NOT from actions.ts, which is "use server" and requires a DB connection)

describe("...", () => {
  it("rejects ...", () => {
    const result = schema.safeParse({ ... });
    expect(result.success).toBe(false);
  });

  it("accepts ... with valid data", () => {
    const result = schema.safeParse({ ... });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.field).toBe("expected");
    }
  });
});
```

**Key conventions:**
- Import `{ describe, it, expect }` from `vitest` (not jest)
- Import schema directly from `src/lib/validations/lesson.ts` — never from `actions.ts`
- Test both rejection (invalid input) and acceptance (valid input) cases
- Use `result.success` type guard before accessing `result.data`
- No `beforeEach`/`afterEach` needed for pure schema tests — no DB, no mocks

---

### `src/__tests__/lessons/youtube.test.ts` (new)

**Analog:** `src/__tests__/auth/register.test.ts` (same Vitest pattern)

Pure function test — `extractYouTubeVideoId` takes a string, returns `string | null`. Test both `youtu.be/ID` and `youtube.com/watch?v=ID` formats, plus an invalid URL returning `null`. Import the function from `src/lib/validations/lesson.ts`.

---

### `src/app/layout.tsx` (modify — add QueryClientProvider)

**Analog:** `src/app/layout.tsx` (existing)

Wrap `{children}` with `<Providers>` from `src/app/providers.tsx`. Import `Providers` and nest it inside the existing `ThemeProvider` wrapper. Keep `defaultTheme="dark"` setting unchanged.

---

### `src/app/dashboard/page.tsx` (modify — replace empty states with real data)

**Analog:** `src/app/dashboard/page.tsx` (existing, lines 1–91)

Same Server Component pattern. Replace `EmptyState` placeholders with actual Drizzle queries. Teacher view shows lesson list cards; student view shows assigned lesson cards. Session pattern stays identical (lines 15–16).

---

## Shared Patterns

### Session Access (applies to all Server Components and Server Actions)

**Source:** `src/app/dashboard/layout.tsx` lines 12–13 and `src/app/(auth)/auth/role-select/actions.ts` lines 19–22

```typescript
// In Server Components (no "use server"):
const session = await auth.api.getSession({ headers: await headers() });
if (!session) redirect("/login");

// In Server Actions ("use server"):
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user) return { error: "Unauthorized" };
```

**Apply to:** all `page.tsx` files under `/dashboard/`, all `actions.ts` files

**Critical:** `headers()` must be `await`-ed in Next.js 15+ (async request APIs). Never call `headers()` synchronously.

---

### Role Guard (applies to teacher-only Server Actions)

**Source:** `src/app/(auth)/auth/role-select/actions.ts` lines 19–22, extended with role check

```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user || session.user.role !== "teacher") {
  return { error: "Unauthorized" };
}
```

**Apply to:** `lessons/actions.ts` (all mutations), `assignments/actions.ts` (all mutations), `api/uploadthing/core.ts` middleware

---

### Server Action Return Type (applies to all actions)

**Source:** `src/app/(auth)/register/actions.ts` line 8

```typescript
export async function actionName(data: unknown): Promise<{ error: string } | { success: true }> {
```

**Apply to:** every Server Action in Phase 2. Never throw to the client — always return `{ error: string }`.

---

### Zod Parse Pattern (applies to all Server Actions)

**Source:** `src/app/(auth)/register/actions.ts` lines 9–19

```typescript
const parsed = schema.safeParse(data);
if (!parsed.success) {
  const firstError = parsed.error.issues[0];
  return { error: firstError?.message ?? "Invalid form data" };
}
// use parsed.data safely below
```

**Apply to:** every Server Action that accepts external input.

---

### Client Form Error Display (applies to all client form components)

**Source:** `src/components/auth/register-form.tsx` lines 59–73 (field errors) and lines 162–168 (server error)

```typescript
// Field-level error:
{errors.fieldName && (
  <p id="fieldName-error" className="text-xs text-destructive">
    {errors.fieldName.message}
  </p>
)}

// Server-level error:
{serverError && (
  <p className="text-sm text-destructive" role="alert">
    {serverError}
  </p>
)}
```

**Apply to:** `lesson-builder.tsx`, any assignment form component.

---

### Dark Theme Tokens (applies to all new components and pages)

**Source:** `src/app/dashboard/page.tsx` lines 29–30, `src/components/dashboard/sidebar.tsx` lines 56–59, `src/components/dashboard/empty-state.tsx` lines 11–14

```typescript
// Page/section headings:
className="text-2xl font-semibold text-foreground"
className="text-xl font-semibold text-foreground"

// Muted/secondary text:
className="text-sm text-muted-foreground"

// Borders:
className="border-border"

// Active/selected state:
className="border-primary bg-primary/10 text-foreground"

// Hover state:
className="hover:bg-muted hover:text-foreground"

// Destructive/error:
className="text-destructive"
```

**Apply to:** all new components and pages in Phase 2.

---

### DB Instance Import (applies to all Server Actions and Server Components querying data)

**Source:** `src/lib/db/index.ts` lines 1–6, used in `src/app/(auth)/auth/role-select/actions.ts` line 5

```typescript
import { db } from "@/lib/db";
```

**Apply to:** all Server Actions doing Drizzle queries, all Server Component pages fetching data.

---

### ID Generation (applies to all Server Actions inserting new rows)

**Source:** `src/app/(auth)/auth/role-select/actions.ts` (crypto.randomUUID pattern referenced in research)

```typescript
id: crypto.randomUUID(),
```

**Apply to:** every `db.insert(...).values({ id: crypto.randomUUID(), ... })` call. No external UUID library needed — `crypto.randomUUID()` is built into Node 18+ and the Edge Runtime.

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/app/api/uploadthing/core.ts` | middleware | file-I/O | No UploadThing or file upload handlers exist in Phase 1 — use RESEARCH.md Pattern 2 exactly |
| `src/app/providers.tsx` | provider | event-driven | No TanStack Query provider exists yet — use RESEARCH.md Pattern 4 exactly |

---

## Metadata

**Analog search scope:** `src/app/`, `src/components/`, `src/lib/`, `src/__tests__/`
**Files scanned:** 24 source files (complete Phase 1 codebase)
**Pattern extraction date:** 2026-05-11

**Anti-patterns documented in RESEARCH.md to enforce during planning:**
- Never export schemas (or any non-function) from `"use server"` files — project memory `feedback_use_server_exports.md`
- Never use `UPLOADTHING_SECRET` env var — v7 uses `UPLOADTHING_TOKEN`
- Never use `useQuery` for lesson/assignment list reads — Server Components fetch directly
- Always `await headers()` before passing to `auth.api.getSession()`
- Always `ORDER BY lessonSection.order ASC` when querying sections
