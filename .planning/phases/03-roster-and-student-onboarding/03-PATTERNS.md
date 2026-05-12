# Phase 3: Roster and Student Onboarding - Pattern Map

**Mapped:** 2026-05-11
**Files analyzed:** 14 new/modified files
**Analogs found:** 13 / 14

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/lib/db/schema.ts` | model | CRUD | `src/lib/db/schema.ts` (self — additive) | exact |
| `src/lib/validations/roster.ts` | utility | transform | `src/lib/validations/lesson.ts` | exact |
| `src/app/dashboard/students/actions.ts` | service | CRUD | `src/app/dashboard/assignments/actions.ts` | exact |
| `src/app/dashboard/students/page.tsx` | controller | request-response | `src/app/dashboard/assignments/page.tsx` | exact |
| `src/app/dashboard/students/[studentId]/page.tsx` | controller | request-response | `src/app/dashboard/assignments/page.tsx` | exact |
| `src/app/dashboard/join/page.tsx` | controller | request-response | `src/app/dashboard/assignments/page.tsx` | role-match |
| `src/app/join/[code]/page.tsx` | controller | request-response | `src/app/dashboard/assignments/page.tsx` | role-match |
| `src/app/(auth)/register/page.tsx` | controller | request-response | `src/app/(auth)/register/page.tsx` (self — modified) | exact |
| `src/app/(auth)/register/actions.ts` | service | request-response | `src/app/(auth)/register/actions.ts` (self — modified) | exact |
| `src/components/roster/student-card.tsx` | component | request-response | `src/components/lessons/student-lesson-card.tsx` | role-match |
| `src/components/roster/remove-student-dialog.tsx` | component | request-response | `src/components/lessons/delete-lesson-button.tsx` | exact |
| `src/components/roster/invite-link-block.tsx` | component | request-response | `src/components/lessons/assign-lesson-form.tsx` | role-match |
| `src/components/roster/join-code-form.tsx` | component | request-response | `src/components/auth/register-form.tsx` | role-match |
| `src/components/roster/score-history-table.tsx` | component | request-response | `src/components/dashboard/empty-state.tsx` | role-match |
| `src/__tests__/roster/join-code.test.ts` | test | transform | `src/__tests__/auth/register.test.ts` | exact |
| `src/__tests__/roster/invite-actions.test.ts` | test | CRUD | `src/__tests__/lessons/actions.test.ts` | exact |
| `src/__tests__/roster/redeem-actions.test.ts` | test | CRUD | `src/__tests__/lessons/actions.test.ts` | exact |
| `src/__tests__/roster/roster-actions.test.ts` | test | CRUD | `src/__tests__/lessons/actions.test.ts` | exact |

---

## Pattern Assignments

### `src/lib/db/schema.ts` (model, CRUD — additive changes)

**Analog:** `src/lib/db/schema.ts` (existing file, two additions)

**Addition 1 — `teacherInvite` table.** Copy the index declaration style from `assignment` table (lines 136-153):

```typescript
// src/lib/db/schema.ts lines 136-153 — index + uniqueIndex pattern to copy
export const assignment = pgTable("assignment", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => lesson.id, { onDelete: "cascade" }),
  ...
}, (table) => [
  index("assignment_student_idx").on(table.studentId),
  index("assignment_teacher_idx").on(table.teacherId),
  index("assignment_lesson_idx").on(table.lessonId),
  uniqueIndex("assignment_lesson_student_unique_idx").on(table.lessonId, table.studentId),
]);
```

New `teacherInvite` table must follow this exact index declaration style:
- `index(name).on(col)` for single-column lookup indexes
- `uniqueIndex(name).on(col)` for uniqueness constraints
- Index names follow pattern `tableshort_column_idx`

**Addition 2 — `uniqueIndex` on `teacherStudent`.** Current `teacherStudent` (lines 85-97) has two regular indexes but no composite unique constraint. The `assignment` table at line 152 shows how to add it:

```typescript
// CURRENT teacherStudent (lines 85-97) — missing unique constraint:
}, (table) => [
  index("ts_teacher_idx").on(table.teacherId),
  index("ts_student_idx").on(table.studentId),
  // ADD THIS:
  uniqueIndex("ts_teacher_student_unique_idx").on(table.teacherId, table.studentId),
]);
```

**Imports pattern** (line 1 — already present, no change needed):
```typescript
import { pgTable, text, boolean, timestamp, index, integer, uniqueIndex } from "drizzle-orm/pg-core";
```

---

### `src/lib/validations/roster.ts` (utility, transform)

**Analog:** `src/lib/validations/lesson.ts`

**Imports pattern** (lines 1-1):
```typescript
import { z } from "zod";
```

**Core pattern** (lines 18-57 of lesson.ts — named exports with inferred types):
```typescript
// src/lib/validations/lesson.ts lines 18-68 — schema + type export pattern
export const assignmentSchema = z.object({
  lessonId: z.string().min(1, "Lesson is required"),
  studentId: z.string().min(1, "Student is required"),
});

export type AssignmentInput = z.infer<typeof assignmentSchema>;
```

New `roster.ts` must follow the same convention: one schema per export, matching `export type X = z.infer<typeof xSchema>` pattern. No `"use server"` directive — this is a plain module.

**Validation schema for join code** (based on D-06 spec):
```typescript
// 6-char uppercase alphanumeric — validates format only, not DB existence
// Regex [A-Z2-9]+ covers SAFE_CHARS (ABCDEFGHJKLMNPQRSTUVWXYZ23456789)
// which excludes 0, O, 1, I, L per Claude's Discretion
export const joinCodeSchema = z.object({
  code: z
    .string()
    .length(6, "Join code must be 6 characters")
    .regex(/^[A-Z2-9]+$/, "Invalid join code format")
    .transform((val) => val.toUpperCase()),
});
export type JoinCodeInput = z.infer<typeof joinCodeSchema>;
```

---

### `src/app/dashboard/students/actions.ts` (service, CRUD)

**Analog:** `src/app/dashboard/assignments/actions.ts`

**Imports pattern** (lines 1-9):
```typescript
"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user, teacherStudent, assignment, lesson } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { assignmentSchema, addStudentByEmailSchema } from "@/lib/validations/lesson";
```

New file replaces the last two imports with:
```typescript
import { teacherInvite, teacherStudent, user } from "@/lib/db/schema";
import { eq, and, gt, desc } from "drizzle-orm";
import { joinCodeSchema } from "@/lib/validations/roster";
```

**Auth pattern** (lines 14-17 — copy exactly):
```typescript
const session = await auth.api.getSession({ headers: await headers() });

if (!session?.user || session.user.role !== "teacher") {
  return { error: "Unauthorized" };
}
```

For `redeemJoinCodeAction`, role check is `role !== "student"`.

**Core CRUD pattern — insert with conflict guard** (lines 55-61):
```typescript
await db.insert(assignment).values({
  id: crypto.randomUUID(),
  lessonId,
  studentId,
  teacherId: session.user.id,
}).onConflictDoNothing();
```

Copy this exact pattern for `teacherStudent` insert and `teacherInvite` insert. Use `.onConflictDoNothing()` on `teacherStudent` insert as belt-and-suspenders guard.

**SELECT with existence check pattern** (lines 41-53):
```typescript
const [rosterRow] = await db
  .select()
  .from(teacherStudent)
  .where(
    and(
      eq(teacherStudent.teacherId, session.user.id),
      eq(teacherStudent.studentId, studentId)
    )
  )
  .limit(1);

if (!rosterRow) {
  return { error: "Student not in your roster" };
}
```

Copy destructure-into-array + `.limit(1)` + null check for all single-row lookups.

**Error handling pattern** (lines 12-13, 20-23):
```typescript
): Promise<{ error: string } | { success: true }> {
  ...
  const parsed = assignmentSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { error: firstError?.message ?? "Invalid form data" };
  }
```

**`revalidatePath` pattern** (line 62):
```typescript
revalidatePath("/dashboard/assignments");
return { success: true };
```

For roster actions use `revalidatePath("/dashboard/students")`.

**DELETE pattern** (copy from Drizzle, same project conventions):
```typescript
await db
  .delete(teacherStudent)
  .where(
    and(
      eq(teacherStudent.teacherId, session.user.id),
      eq(teacherStudent.studentId, studentId)
    )
  );
```

Always filter by both `teacherId = session.user.id` AND the target ID — never by target ID alone (IDOR protection).

---

### `src/app/dashboard/students/page.tsx` (controller, request-response)

**Analog:** `src/app/dashboard/assignments/page.tsx`

**Imports pattern** (lines 1-18):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { Users } from "lucide-react";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teacherStudent, teacherInvite, user } from "@/lib/db/schema";
import { EmptyState } from "@/components/dashboard/empty-state";
```

**Auth + role guard pattern** (lines 32-35):
```typescript
const session = await auth.api.getSession({ headers: await headers() });

if (!session?.user || session.user.role !== "teacher") {
  redirect("/login");
}
```

**JOIN query pattern** (lines 50-54):
```typescript
const rosterRows = await db
  .select({ id: user.id, name: user.name })
  .from(teacherStudent)
  .innerJoin(user, eq(teacherStudent.studentId, user.id))
  .where(eq(teacherStudent.teacherId, session.user.id));
```

Extend with additional selected columns (`email: user.email`, `image: user.image`, `joinedAt: teacherStudent.createdAt`) and `.orderBy(desc(teacherStudent.createdAt))`.

**EmptyState usage pattern** (lines 83-87):
```typescript
<EmptyState
  icon={ClipboardList}
  heading="No assignments yet"
  body="Assign a lesson to a student to see it here."
/>
```

For empty roster: heading="No students yet", body with friendly invite-link reference.

**Table structure pattern** (lines 90-133 — `<table>` with `border border-border`, `text-sm`, header row `bg-muted/50`):
```tsx
<div className="overflow-hidden rounded-lg border border-border">
  <table className="w-full text-sm">
    <thead>
      <tr className="border-b border-border bg-muted/50">
        <th className="px-4 py-3 text-left font-medium text-muted-foreground">...</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.id} className="border-b border-border last:border-0">
          <td className="px-4 py-3 text-foreground">...</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

Score history table in `ScoreHistoryTable` component must copy this exact table structure for Phase 5 compatibility.

---

### `src/app/dashboard/students/[studentId]/page.tsx` (controller, request-response)

**Analog:** `src/app/dashboard/assignments/page.tsx`

**Async params pattern** (per Next.js 15+ — same as `searchParams` pattern at line 31):
```typescript
export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || session.user.role !== "teacher") {
    redirect("/login");
  }
```

**Authorization check — verify roster membership** (mirrors lesson ownership check at lines 29-37 of actions.ts):
```typescript
// Verify student is in this teacher's roster (Pitfall 6)
const [rosterRow] = await db
  .select()
  .from(teacherStudent)
  .where(
    and(
      eq(teacherStudent.teacherId, session.user.id),
      eq(teacherStudent.studentId, studentId)
    )
  )
  .limit(1);

if (!rosterRow) {
  redirect("/dashboard/students");
}
```

---

### `src/app/dashboard/join/page.tsx` (controller, request-response)

**Analog:** `src/app/dashboard/assignments/page.tsx` (async searchParams pattern)

**Async searchParams pattern** (lines 28-40):
```typescript
export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }
```

This page renders `JoinCodeForm` with `initialCode={code ?? ""}` prop for pre-filling from redirect.

---

### `src/app/join/[code]/page.tsx` (controller, request-response)

**Analog:** `src/app/dashboard/assignments/page.tsx` (async params + session check)

**Core pattern** — Server Component with redirect-only logic, no UI rendered:
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/register?joinCode=${encodeURIComponent(code)}`);
  }

  redirect(`/dashboard/join?code=${encodeURIComponent(code)}`);
}
```

This page is NOT in `(auth)` route group — place in `src/app/join/[code]/`. Middleware config (`src/middleware.ts`) must NOT be changed.

---

### `src/app/(auth)/register/page.tsx` (controller, request-response — modified)

**Analog:** `src/app/(auth)/register/page.tsx` (self — existing file)

**Current file** (all 20 lines — add `searchParams` prop):
```typescript
// Current signature (line 4):
export default function RegisterPage() {

// New signature — add async searchParams:
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ joinCode?: string }>;
}) {
  const { joinCode } = await searchParams;
  return (
    // ... same Card wrapper ...
    <RegisterForm initialJoinCode={joinCode ?? ""} />
  );
}
```

**Async searchParams reference** — `src/app/dashboard/assignments/page.tsx` lines 27-40 shows the exact same pattern.

---

### `src/app/(auth)/register/actions.ts` (service, request-response — modified)

**Analog:** `src/app/(auth)/register/actions.ts` (self — existing file)

**Current file** (all 45 lines). No changes needed to the action itself. The `RegisterForm` client component handles the sequential second call to `redeemJoinCodeAction` after `registerAction` succeeds. Do not add join code logic inside this file.

**Anti-pattern to avoid:** Do not add `joinCode` as a parameter to `registerAction`. Per anti-patterns in RESEARCH.md, keep actions independent and call them sequentially from the client.

---

### `src/components/roster/student-card.tsx` (component, request-response)

**Analog:** `src/components/lessons/student-lesson-card.tsx`

**Imports pattern** (lines 1-12):
```typescript
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
```

Add Avatar imports:
```typescript
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

**Avatar + initials fallback pattern** — copy from `src/components/dashboard/sidebar.tsx` lines 79-82:
```tsx
<Avatar>
  {userImage && <AvatarImage src={userImage} alt={userName} />}
  <AvatarFallback>{initial}</AvatarFallback>
</Avatar>
```

Where `initial = userName.charAt(0).toUpperCase()` (sidebar line 32).

**Card structure pattern** (student-lesson-card.tsx lines 48-83):
```tsx
<Card>
  <CardHeader className="pb-2">
    <CardTitle className="text-base font-semibold">
      <Link href={`/dashboard/students/${studentId}`} className="hover:underline">
        {studentName}
      </Link>
    </CardTitle>
    <p className="text-sm text-muted-foreground">{email}</p>
  </CardHeader>
  <CardFooter>
    <RemoveStudentDialog studentId={studentId} studentName={studentName} />
  </CardFooter>
</Card>
```

---

### `src/components/roster/remove-student-dialog.tsx` (component, request-response)

**Analog:** `src/components/lessons/delete-lesson-button.tsx` — exact match for this pattern.

**Full pattern** (all 96 lines — copy structure directly):

**Imports pattern** (lines 1-14):
```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { removeStudentAction } from "@/app/dashboard/students/actions";
```

**State + handler pattern** (lines 21-41):
```typescript
const [open, setOpen] = useState(false);
const [isDeleting, setIsDeleting] = useState(false);
const [error, setError] = useState<string | null>(null);

async function handleDelete() {
  setError(null);
  setIsDeleting(true);
  try {
    const result = await removeStudentAction(studentId);
    if ("error" in result) {
      setError("Failed to remove student. Please try again.");
      return;
    }
    setOpen(false);
    router.refresh();
  } finally {
    setIsDeleting(false);
  }
}
```

Note: Use `router.refresh()` instead of `router.push(...)` since removal happens in-page (stays on roster).

**Dialog confirmation copy** (per D-13):
```tsx
<DialogTitle>Remove {studentName} from your roster?</DialogTitle>
<DialogDescription>
  This won't delete their account.
</DialogDescription>
```

**Button pattern** (lines 44-95 — trigger button + destructive confirm):
```tsx
<Button
  variant="ghost"
  className="text-destructive hover:bg-destructive/10"
  onClick={() => setOpen(true)}
>
  Remove
</Button>
```

---

### `src/components/roster/invite-link-block.tsx` (component, request-response)

**Analog:** `src/components/lessons/assign-lesson-form.tsx`

**Client component with server action call pattern** (lines 1-5, 37-59):
```typescript
"use client";

import { useState, useTransition } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
...

const [isPending, startTransition] = useTransition();

function handleAction() {
  startTransition(async () => {
    const result = await someAction(...);
    if ("error" in result) {
      setServerError(result.error);
    } else {
      // success handling
    }
  });
}
```

**Clipboard copy pattern** — use `navigator.clipboard.writeText()` (not `execCommand`):
```typescript
async function handleCopy() {
  await navigator.clipboard.writeText(inviteUrl);
  setCopied(true);
  setTimeout(() => setCopied(false), 2000);
}
```

**Error display pattern** (lines 136-138 of assign-lesson-form.tsx):
```tsx
{serverError && (
  <p className="text-sm text-destructive" role="alert">
    {serverError}
  </p>
)}
```

Props this component receives from parent Server Component (roster page): `code: string`, `expiresAt: Date`, `appUrl: string` (constructed server-side from `process.env.NEXT_PUBLIC_APP_URL`).

---

### `src/components/roster/join-code-form.tsx` (component, request-response)

**Analog:** `src/components/auth/register-form.tsx`

**React Hook Form + Zod resolver pattern** (lines 1-32):
```typescript
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { joinCodeSchema, type JoinCodeInput } from "@/lib/validations/roster";
import { redeemJoinCodeAction } from "@/app/dashboard/students/actions";

export function JoinCodeForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<JoinCodeInput>({
    resolver: zodResolver(joinCodeSchema),
    defaultValues: { code: initialCode },
  });
```

**onSubmit + action call pattern** (lines 37-54 of register-form.tsx):
```typescript
async function onSubmit(data: JoinCodeInput) {
  setServerError(null);
  const result = await redeemJoinCodeAction(data.code);
  if ("error" in result) {
    setServerError(result.error);
    return;
  }
  router.push("/dashboard");
}
```

**Field with error display pattern** (lines 59-75 of register-form.tsx):
```tsx
<div className="flex flex-col gap-1.5">
  <Label htmlFor="code">Join code</Label>
  <Input
    id="code"
    type="text"
    aria-invalid={!!errors.code}
    aria-describedby={errors.code ? "code-error" : undefined}
    {...register("code")}
  />
  {errors.code && (
    <p id="code-error" className="text-xs text-destructive">
      {errors.code.message}
    </p>
  )}
</div>
```

**Server error display + submit button pattern** (lines 163-179):
```tsx
{serverError && (
  <p className="text-sm text-destructive" role="alert">
    {serverError}
  </p>
)}
<Button type="submit" disabled={isSubmitting} className="w-full">
  {isSubmitting ? (
    <>
      <Loader2 size={16} className="animate-spin mr-2" />
      Joining...
    </>
  ) : (
    "Join teacher"
  )}
</Button>
```

**`RegisterForm` join code extension** — when modifying `register-form.tsx` to add optional join code field:
- Add `initialJoinCode` prop
- Extend `useForm` default values: `defaultValues: { ..., joinCode: initialJoinCode }`
- Add optional Input field visible only when `selectedRole === "student"`
- After `registerAction` succeeds, if `data.joinCode` is non-empty, call `redeemJoinCodeAction(data.joinCode)` as a second call; ignore its error (user is still registered), then `router.push("/dashboard")`

---

### `src/components/roster/score-history-table.tsx` (component, request-response)

**Analog:** `src/components/dashboard/empty-state.tsx` (for empty state) + table structure from `src/app/dashboard/assignments/page.tsx`

**Empty state pattern** (empty-state.tsx lines 1-17):
```typescript
import type { LucideIcon } from "lucide-react";

interface ScoreHistoryTableProps {
  // Phase 3: no data prop needed — always renders empty state
  // Phase 5: add scores prop
}

export function ScoreHistoryTable(_props: ScoreHistoryTableProps) {
  return (
    <div>
      {/* Empty state — Phase 3 stub per D-15 */}
      <div className="flex flex-col items-center rounded-lg border border-dashed border-border py-12 text-center">
        <p className="mt-4 text-sm text-muted-foreground">No scores yet</p>
        <p className="mt-2 max-w-[280px] text-base text-muted-foreground">
          The student hasn&apos;t used the chord timer yet.
        </p>
      </div>

      {/* Correctly-structured empty table — Phase 5 fills this in with real data */}
      <div className="overflow-hidden rounded-lg border border-border mt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Chord Combination
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Count
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Date
              </th>
            </tr>
          </thead>
          <tbody>{/* Phase 5 populates rows here */}</tbody>
        </table>
      </div>
    </div>
  );
}
```

Column names (Chord Combination, Count, Date) must match `chordTimerScore` schema: `chordPair`, `count`, `recordedAt` (lines 174-182 of schema.ts).

---

### Test files: `src/__tests__/roster/*.test.ts`

**Analog:** `src/__tests__/auth/register.test.ts`

**Test file structure pattern** (lines 1-77 — Zod schema isolation):
```typescript
import { describe, it, expect } from "vitest";
import { z } from "zod";

// Test the Zod schema in isolation (extracted here to avoid importing
// server-side modules that require a DB connection)
const joinCodeSchema = z.object({ ... }); // copy schema inline

describe("Join code validation", () => {
  it("rejects codes shorter than 6 characters", () => {
    const result = joinCodeSchema.safeParse({ code: "ABC" });
    expect(result.success).toBe(false);
  });

  it("accepts valid 6-char uppercase code", () => {
    const result = joinCodeSchema.safeParse({ code: "ABC234" });
    expect(result.success).toBe(true);
  });
});
```

**Stub test pattern** (actions.test.ts — for server action tests that need DB):
```typescript
import { describe, it } from "vitest";

describe("roster actions", () => {
  it.todo("redeemJoinCodeAction rejects non-students");
  it.todo("redeemJoinCodeAction returns D-09 error for expired code");
  it.todo("redeemJoinCodeAction returns D-08 error for already-connected student");
});
```

Use `it.todo()` for DB-dependent tests. Implement pure-function tests (schema validation, `generateJoinCode`) with real assertions.

---

## Shared Patterns

### Authentication Guard
**Source:** `src/app/dashboard/assignments/actions.ts` lines 14-17 and `src/app/dashboard/assignments/page.tsx` lines 32-35
**Apply to:** All new Server Actions and Server Component pages

Server Actions (role check):
```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user || session.user.role !== "teacher") {
  return { error: "Unauthorized" };
}
```

Server Component pages (redirect):
```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user || session.user.role !== "teacher") {
  redirect("/login");
}
```

### Server Action Return Type
**Source:** `src/app/dashboard/assignments/actions.ts` line 12-13
**Apply to:** All new Server Actions

```typescript
): Promise<{ error: string } | { success: true }> {
```

### Zod Validation in Actions
**Source:** `src/app/dashboard/assignments/actions.ts` lines 20-24
**Apply to:** All new Server Actions that accept user input

```typescript
const parsed = schemaName.safeParse(data);
if (!parsed.success) {
  const firstError = parsed.error.issues[0];
  return { error: firstError?.message ?? "Invalid form data" };
}
```

### Schema Placement Rule
**Source:** `src/lib/validations/auth.ts`, `src/lib/validations/lesson.ts` (confirmed by `feedback_use_server_exports.md` in user memory)
**Apply to:** All new Zod schemas

Schemas live in `src/lib/validations/` as plain modules (no `"use server"` directive). Never export schemas from `"use server"` files. Import schemas in both actions and client components.

### Drizzle Single-Row Lookup
**Source:** `src/app/dashboard/assignments/actions.ts` lines 41-48
**Apply to:** All single-row DB lookups

```typescript
const [rowName] = await db
  .select()
  .from(tableName)
  .where(and(eq(table.col1, val1), eq(table.col2, val2)))
  .limit(1);

if (!rowName) {
  return { error: "..." };
}
```

### Client Component Error Display
**Source:** `src/components/auth/register-form.tsx` lines 163-165
**Apply to:** All new client components that call Server Actions

```tsx
{serverError && (
  <p className="text-sm text-destructive" role="alert">
    {serverError}
  </p>
)}
```

### Loading State on Submit Button
**Source:** `src/components/auth/register-form.tsx` lines 170-179 and `src/components/lessons/delete-lesson-button.tsx` lines 73-81
**Apply to:** All buttons that trigger Server Actions

```tsx
<Button type="submit" disabled={isSubmitting}>
  {isSubmitting ? (
    <>
      <Loader2 size={16} className="animate-spin mr-2" />
      Loading...
    </>
  ) : (
    "Label"
  )}
</Button>
```

### Avatar with Initials Fallback
**Source:** `src/components/dashboard/sidebar.tsx` lines 32, 79-82
**Apply to:** `student-card.tsx`, any component displaying a user avatar

```tsx
const initial = userName.charAt(0).toUpperCase();
// ...
<Avatar>
  {userImage && <AvatarImage src={userImage} alt={userName} />}
  <AvatarFallback>{initial}</AvatarFallback>
</Avatar>
```

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/lib/utils.ts` (generateJoinCode addition) | utility | transform | No crypto-based code generation utility exists in codebase; use RESEARCH.md Pattern 2 with `crypto.getRandomValues` + SAFE_CHARS alphabet excluding ambiguous characters |

---

## Metadata

**Analog search scope:** `src/app/`, `src/components/`, `src/lib/`, `src/__tests__/`
**Files scanned:** 20
**Pattern extraction date:** 2026-05-11
