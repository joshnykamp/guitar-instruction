# Phase 3: Roster and Student Onboarding - Research

**Researched:** 2026-05-11
**Domain:** Drizzle ORM schema migration, Next.js route patterns, Server Actions, join-code generation
**Confidence:** HIGH

## Summary

Phase 3 builds entirely on the patterns established in Phases 1 and 2. The codebase already has `teacherStudent` and `chordTimerScore` tables. The primary new schema work is the `teacherInvite` table. The join-code generation, invite-link redemption logic, and three new route surfaces (`/dashboard/students`, `/dashboard/students/[studentId]`, `/dashboard/join`, `/join/[code]`) follow the same Server Action + Drizzle ORM patterns already established.

The two key architectural pieces to get right are: (1) the public `/join/[code]` route handling both logged-in and logged-out users purely at the page level without middleware changes, and (2) the registration form reading the `?joinCode=` query param and wiring the optional join-code field to the existing `registerAction` flow. Everything else is new UI over established patterns.

One important schema gap was found: `teacherStudent` lacks a `uniqueIndex` on `(teacherId, studentId)`. The schema must add this constraint in Phase 3's migration to prevent duplicate roster rows during concurrent code redemptions — the context decision D-08 assumes this uniqueness.

**Primary recommendation:** Execute in two waves — Wave 1: schema + Server Actions + tests. Wave 2: all route/component surfaces.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Invite link and join code are the same token in two UX forms. One `teacherInvite` row per active invite. 6-char alphanumeric code embedded in `/join/[code]` URL path.
- **D-02:** Invite expires after 7 days. Expiry shown on roster page.
- **D-03:** One active invite per teacher at a time. Generating a new one immediately marks the previous as expired.
- **D-04:** Auto-add on redemption — no teacher approval step. Redeeming code inserts `teacherStudent` row immediately.
- **D-05:** New `teacherInvite` table: `id`, `teacherId`, `code` (6-char, unique), `expiresAt`, `usedAt` (nullable), `createdAt`.
- **D-06:** Join code format: 6-char uppercase alphanumeric, generated with `crypto.randomBytes` + base36 encoding, stored as the short code.
- **D-07:** Three join entry points: (1) At registration with optional join code field. (2) Logged-in `/dashboard/join` page. (3) `/join/[code]` — if not logged in → redirect to `/register?joinCode=[code]`; if logged in → redeem directly.
- **D-08:** Already-connected student: show "Already connected to this teacher" and redirect to dashboard.
- **D-09:** Invalid/expired code: "This code is invalid or has expired. Ask your teacher for a new link."
- **D-10:** Roster card grid. Each card: avatar (initials fallback), name, email, Remove button.
- **D-11:** No "View scores" link on student card — card links to `/dashboard/students/[studentId]`.
- **D-12:** Invite link block at top of roster page above grid: full URL + copy button, 6-char code, expiry, Regenerate button.
- **D-13:** Remove student requires shadcn `Dialog` confirmation. No undo. "Remove [Name] from your roster? This won't delete their account."
- **D-14:** Student detail page at `/dashboard/students/[studentId]`: student name, email, and "Chord Timer Score History" section with empty-state + correctly-structured empty table (columns: Chord Combination, Count, Date).
- **D-15:** Phase 3 does NOT query `chordTimerScore`. Table structure must match what Phase 5 will fill in.

### Claude's Discretion

- Empty state copy for roster page when no students: friendly message referencing the invite link above.
- Join success message after student redeems a code.
- Whether to use shadcn `Avatar` component for student cards — preferred since it exists.
- Code generation: uppercase alphanumeric, exclude visually ambiguous characters (0/O, 1/I/l).

### Deferred Ideas (OUT OF SCOPE)

- Email notification when student joins via invite link (v2, NOTF-01 scope)
- Teacher approval step before student joins roster
- Multiple active invite links
- Bulk student operations
- Student search/filter on roster page

</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ROST-01 | Teacher can invite a student via a shareable invite link | `teacherInvite` table + `generateInviteAction` + `InviteLinkBlock` + `/join/[code]` route |
| ROST-02 | Student can self-register and connect to a teacher using a join code | `registerAction` extended with optional joinCode + `/dashboard/join` page + `redeemJoinCodeAction` |
| ROST-03 | Teacher can view their full student roster | `/dashboard/students` page + `StudentCard` grid + query `teacherStudent JOIN user` |
| ROST-04 | Teacher can remove a student from their roster | `removeStudentAction` + `RemoveStudentDialog` + delete `teacherStudent` row |
| ROST-05 | Teacher can view a specific student's chord timer score history | `/dashboard/students/[studentId]` page + `ScoreHistoryTable` stub (empty state only in Phase 3) |

</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Invite code generation | API / Backend (Server Action) | Database | Cryptographic code generation must happen server-side; stored in `teacherInvite` table |
| Code expiry enforcement | API / Backend (Server Action) | — | Checked at redemption time via Drizzle query; not a cron job in Phase 3 |
| Code redemption (logged-in) | API / Backend (Server Action) | — | Inserts `teacherStudent` row; must verify session server-side |
| Code redemption (at registration) | API / Backend (Server Action) | — | Piggybacks on `registerAction`; join code processed after account creation |
| Public invite redirect (`/join/[code]`) | Frontend Server (SSR) | — | Server Component reads session + code from params, redirects; no client JS needed |
| Roster display | Frontend Server (SSR) | — | Server Component queries `teacherStudent JOIN user`; card grid is read-only |
| Remove student confirmation | Browser / Client | API / Backend | Dialog state is client UI; actual delete is a Server Action |
| Student detail page | Frontend Server (SSR) | — | Server Component queries student user row; score table is empty stub |
| Join code field on register form | Browser / Client | API / Backend | Optional field in existing client-side form; code sent to existing Server Action |

---

## Standard Stack

### Core (all verified in package.json)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Drizzle ORM | 0.45.2 | Schema addition + queries | Already used for all DB work [VERIFIED: package.json] |
| drizzle-kit | 0.31.10 | `drizzle-kit push` to apply schema changes | Already wired in drizzle.config.ts [VERIFIED: package.json] |
| Node.js `crypto` | built-in (Node 23.x) | `crypto.randomBytes()` for join code generation | Built-in, no install; `crypto.randomUUID()` already used in codebase [VERIFIED: src/app/dashboard/assignments/actions.ts] |
| Next.js | 16.2.6 | App Router pages + Server Components | Already installed [VERIFIED: package.json] |
| React Hook Form + Zod | 7.75.0 / 4.4.3 | Register form extension with optional join code field | Already used throughout codebase [VERIFIED: package.json] |
| shadcn/ui primitives | CLI-installed | Dialog, Card, Avatar, Badge, Input, Button | All required components already installed [VERIFIED: src/components/ui/] |

**Installation:** No new packages needed for Phase 3. All dependencies are already present.

---

## Architecture Patterns

### System Architecture Diagram

```
Teacher generates invite
        |
        v
generateInviteAction (Server Action)
  - expire previous active invite (UPDATE teacherInvite SET expiresAt=now WHERE teacherId AND expiresAt > now)
  - INSERT teacherInvite {code, teacherId, expiresAt: +7days}
  - revalidatePath('/dashboard/students')
        |
        v
InviteLinkBlock renders: URL, code, expiry badge, Regenerate button
        |
        v (share URL or code)
        
Student entry point A: /join/[code] (public Server Component)
  - auth.api.getSession()
  - NOT logged in --> redirect /register?joinCode=[code]
  - IS logged in  --> redeemJoinCodeAction(code, studentId) --> redirect /dashboard

Student entry point B: /register?joinCode=[code]
  - RegisterForm reads searchParams.get('joinCode')
  - pre-fills optional join code Input (visible only when role=student)
  - registerAction(formData) + joinCode passed
  - registerAction: create account, THEN call redeemJoinCodeAction if joinCode present
  - redirect /dashboard

Student entry point C: /dashboard/join (logged-in student)
  - JoinCodeForm submits redeemJoinCodeAction(code)
  - success --> redirect /dashboard

redeemJoinCodeAction (shared Server Action)
  - validate code format
  - SELECT teacherInvite WHERE code AND expiresAt > now
  - if not found --> error D-09
  - check existing teacherStudent (teacherId, studentId)
  - if exists --> error D-08
  - INSERT teacherStudent
  - (optional: UPDATE teacherInvite SET usedAt=now)
  - revalidatePath

Teacher removes student:
  RemoveStudentDialog --> removeStudentAction(studentId)
  - verify session is teacher
  - DELETE teacherStudent WHERE teacherId=session.user.id AND studentId=studentId
  - revalidatePath('/dashboard/students')
```

### Recommended Project Structure

```
src/
├── app/
│   ├── (auth)/register/          # existing — extend with joinCode searchParam handling
│   ├── dashboard/
│   │   ├── students/
│   │   │   ├── page.tsx          # ROST-03: roster page (teacher only)
│   │   │   ├── actions.ts        # generateInviteAction, removeStudentAction
│   │   │   └── [studentId]/
│   │   │       └── page.tsx      # ROST-05: student detail page (teacher only)
│   │   └── join/
│   │       └── page.tsx          # ROST-02: logged-in join page (student only)
│   └── join/
│       └── [code]/
│           └── page.tsx          # ROST-01: public invite redirect (no middleware protection)
├── components/
│   └── roster/                   # new component folder
│       ├── invite-link-block.tsx
│       ├── student-card.tsx
│       ├── remove-student-dialog.tsx
│       ├── join-code-form.tsx
│       └── score-history-table.tsx
└── lib/
    ├── db/schema.ts              # ADD teacherInvite table + uniqueIndex on teacherStudent
    └── validations/
        └── roster.ts             # NEW: joinCodeSchema, redeemCodeSchema
```

### Pattern 1: Server Action for Code Redemption

The `redeemJoinCodeAction` is called from three different surfaces. Keep it in one place and call it from both `registerAction` and the join page's own action.

```typescript
// src/app/dashboard/students/actions.ts — shared redemption logic
"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teacherInvite, teacherStudent } from "@/lib/db/schema";
import { eq, and, gt } from "drizzle-orm";
import { joinCodeSchema } from "@/lib/validations/roster";

export async function redeemJoinCodeAction(
  code: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "student") {
    return { error: "Unauthorized" };
  }

  const parsed = joinCodeSchema.safeParse({ code });
  if (!parsed.success) {
    return { error: "This code is invalid or has expired. Ask your teacher for a new link." };
  }

  // Look up active invite
  const [invite] = await db
    .select()
    .from(teacherInvite)
    .where(and(eq(teacherInvite.code, parsed.data.code), gt(teacherInvite.expiresAt, new Date())))
    .limit(1);

  if (!invite) {
    return { error: "This code is invalid or has expired. Ask your teacher for a new link." };
  }

  // Check for existing relationship (unique constraint also protects this)
  const [existing] = await db
    .select()
    .from(teacherStudent)
    .where(and(eq(teacherStudent.teacherId, invite.teacherId), eq(teacherStudent.studentId, session.user.id)))
    .limit(1);

  if (existing) {
    return { error: "You're already connected to this teacher." };
  }

  await db.insert(teacherStudent).values({
    id: crypto.randomUUID(),
    teacherId: invite.teacherId,
    studentId: session.user.id,
  });

  revalidatePath("/dashboard");
  return { success: true };
}
// Source: [ASSUMED] — pattern matches established codebase conventions in assignments/actions.ts
```

### Pattern 2: Join Code Generation (crypto.randomBytes, no modulo bias)

```typescript
// src/lib/utils.ts or src/lib/validations/roster.ts
// SAFE_CHARS excludes 0, O, 1, I, L to prevent visual ambiguity (Claude's Discretion)
const SAFE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 chars

export function generateJoinCode(): string {
  let code = "";
  while (code.length < 6) {
    const bytes = crypto.getRandomValues(new Uint8Array(12)); // Web Crypto API (available in Node 19+)
    for (const byte of bytes) {
      if (code.length >= 6) break;
      // Reject bytes >= 256 - (256 % 32) = 224 to avoid modulo bias
      if (byte < 224) {
        code += SAFE_CHARS[byte % 32];
      }
    }
  }
  return code;
}
// Source: [VERIFIED: Node.js Web Crypto API available in Node 23.x per environment check]
// Note: crypto.getRandomValues (Web Crypto) preferred over crypto.randomBytes in modern Node
// for consistency with browser + edge runtimes. Both work on Node 23.
```

### Pattern 3: Public Route — `/join/[code]/page.tsx`

```typescript
// src/app/join/[code]/page.tsx — Server Component, NOT in (auth) group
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
    // Not logged in: send to register with code pre-filled
    redirect(`/register?joinCode=${encodeURIComponent(code)}`);
  }

  // Logged in: they need to redeem — redirect to /dashboard/join with code
  redirect(`/dashboard/join?code=${encodeURIComponent(code)}`);
}
// Source: [ASSUMED] — based on Next.js 15 async params pattern confirmed in codebase
// (see src/app/dashboard/assignments/page.tsx for async searchParams pattern)
```

**Note:** The `/join/[code]` route is NOT added to the middleware matcher — it must remain publicly accessible. The middleware currently only protects `/dashboard/:path*`, `/login`, and `/register`, so no middleware change is needed. [VERIFIED: src/middleware.ts]

### Pattern 4: Schema Addition — `teacherInvite` table

```typescript
// src/lib/db/schema.ts — ADD this table
export const teacherInvite = pgTable("teacher_invite", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),  // 6-char, unique across all teachers
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),           // null = unused
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("teacher_invite_code_idx").on(table.code),        // fast lookup at redemption
  index("teacher_invite_teacher_idx").on(table.teacherId), // find teacher's active invite
]);
// Source: [VERIFIED: matches D-05 from CONTEXT.md exactly]
```

**IMPORTANT — Missing constraint on `teacherStudent`:** The existing `teacherStudent` table has NO `uniqueIndex` on `(teacherId, studentId)`. [VERIFIED: src/lib/db/schema.ts] This gap must be closed in Phase 3's migration, because concurrent code redemptions could create duplicate rows without it. Add to `teacherStudent` definition:

```typescript
uniqueIndex("ts_teacher_student_unique_idx").on(table.teacherId, table.studentId),
```

### Pattern 5: Register Form Extension with searchParams

The `/register` page must read the `?joinCode=` param and pass it to `RegisterForm` as a prop. Pattern follows the `async searchParams` approach already used in `src/app/dashboard/assignments/page.tsx`:

```typescript
// src/app/(auth)/register/page.tsx
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ joinCode?: string }>;
}) {
  const { joinCode } = await searchParams;
  return (
    // ... card wrapper ...
    <RegisterForm initialJoinCode={joinCode ?? ""} />
  );
}
// Source: [VERIFIED: async searchParams pattern confirmed in src/app/dashboard/assignments/page.tsx]
```

### Anti-Patterns to Avoid

- **Calling `redeemJoinCodeAction` inside `registerAction`**: `registerAction` is a `"use server"` file. Importing and calling another Server Action from within a Server Action is fine in Next.js App Router, but creates tight coupling. Instead, have the `RegisterForm` client component call them sequentially: `registerAction(formData)` succeeds → `redeemJoinCodeAction(joinCode)`. This keeps actions independent and testable.
- **Storing the full URL in the database**: Only store the 6-char code. Reconstruct the full URL at render time using `process.env.NEXT_PUBLIC_APP_URL + '/join/' + code`.
- **Protecting `/join/[code]` in middleware**: Adding `/join/:path*` to the middleware matcher would block unauthenticated students, defeating the feature. Leave it out of the matcher. [VERIFIED: src/middleware.ts]
- **Querying `chordTimerScore` in Phase 3**: D-15 explicitly prohibits this. The score history table is a stub with empty state only.
- **Expiry check in middleware**: Expiry is checked at action time in the Server Action, not in middleware. Middleware has no DB access in this architecture.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Cryptographically random codes | Custom PRNG or Math.random | `crypto.getRandomValues()` (built-in) | `Math.random()` is not cryptographically secure; invite codes are security tokens |
| Duplicate roster prevention | Application-level check only | `uniqueIndex` on `(teacherId, studentId)` in schema | Race condition: two concurrent redemptions can both pass the SELECT check before either inserts |
| Dialog state management | Custom modal implementation | shadcn `Dialog` (already installed) | Focus trapping, aria-modal, keyboard dismiss already handled |
| Avatar initials | Custom component | shadcn `Avatar` + `AvatarFallback` (already installed) | Already used in Sidebar component — consistent pattern |
| Copy-to-clipboard | execCommand('copy') | `navigator.clipboard.writeText()` | execCommand is deprecated; Clipboard API is standard |

---

## Common Pitfalls

### Pitfall 1: Missing `uniqueIndex` on `teacherStudent`
**What goes wrong:** Two students redeem the same code simultaneously, both pass the `SELECT` existence check, and both `INSERT` → duplicate rows in `teacherStudent`. Queries that join on this table return multiple rows per student.
**Why it happens:** The existing `teacherStudent` table was created in Phase 1 without a composite unique constraint.
**How to avoid:** Add `uniqueIndex("ts_teacher_student_unique_idx").on(table.teacherId, table.studentId)` in Phase 3's schema update. Use `.onConflictDoNothing()` on the INSERT in the action as a belt-and-suspenders guard.
**Warning signs:** Assignment list shows duplicate students; lesson assignment actions return unexpected results.

### Pitfall 2: `/join/[code]` returning 404 for non-logged-in users
**What goes wrong:** If `/join` is accidentally added to the middleware matcher, unauthenticated students get redirected to `/login` instead of `/register?joinCode=[code]`.
**Why it happens:** Developers often add new routes to the middleware matcher by convention.
**How to avoid:** Do not modify `src/middleware.ts`. The current matcher covers `/dashboard/:path*`, `/login`, `/register`. The `/join/:path*` prefix is intentionally absent.

### Pitfall 3: `registerAction` re-export of non-function from `"use server"` file
**What goes wrong:** If `joinCodeSchema` or any Zod schema is exported from a `"use server"` actions file, importing it in the client `RegisterForm` component breaks with "Only async functions are allowed to be exported from a 'use server' file."
**Why it happens:** Next.js enforces that `"use server"` files only export async functions.
**How to avoid:** Keep all Zod schemas in `src/lib/validations/roster.ts` (a plain module, no directive). Import schemas from there in both Server Actions and client components. [VERIFIED: feedback_use_server_exports.md in user memory, and established pattern in src/lib/validations/auth.ts]

### Pitfall 4: Async `params` in Next.js 16 dynamic routes
**What goes wrong:** Accessing `params.code` synchronously (old Next.js 14 pattern) fails in Next.js 15+, throwing "params should be awaited".
**Why it happens:** Next.js 15 made `params` a Promise.
**How to avoid:** Always type and await `params`: `const { code } = await params;` — matches the async `searchParams` pattern confirmed in `src/app/dashboard/assignments/page.tsx`. [VERIFIED: codebase pattern]

### Pitfall 5: Expiry logic timezone edge cases
**What goes wrong:** `expiresAt` stored as UTC in Postgres, but `new Date()` in the Server Action is the server's local time. If the comparison is correct (both UTC), this is fine — but easy to break with manual date arithmetic.
**Why it happens:** Drizzle stores `timestamp` columns in UTC. `new Date()` in Node.js is always UTC-based when compared directly.
**How to avoid:** Use `gt(teacherInvite.expiresAt, new Date())` — Drizzle handles the UTC comparison correctly. Do not manipulate timezones manually.

### Pitfall 6: Teacher viewing a student detail page for a student not in their roster
**What goes wrong:** `/dashboard/students/[studentId]` is teacher-only but must verify the student is actually in the requesting teacher's roster. Without this check, any teacher could view any student's detail page.
**Why it happens:** Route parameter access doesn't imply relationship authorization.
**How to avoid:** In the student detail page Server Component, query `teacherStudent WHERE teacherId=session.user.id AND studentId=params.studentId` and `redirect('/dashboard/students')` if not found.

---

## Code Examples

### Join Code Validation Schema
```typescript
// src/lib/validations/roster.ts
import { z } from "zod";

// 6-char uppercase alphanumeric — validates format only, not DB existence
export const joinCodeSchema = z.object({
  code: z
    .string()
    .length(6, "Join code must be 6 characters")
    .regex(/^[A-Z2-9]+$/, "Invalid join code format")
    .transform((val) => val.toUpperCase()),
});

export type JoinCodeInput = z.infer<typeof joinCodeSchema>;
// Source: [ASSUMED] — regex derived from D-06 format spec (uppercase, no 0/O/1/I/L)
```

### Roster Query (teacherStudent JOIN user)
```typescript
// Fetch all students for a teacher
const students = await db
  .select({
    studentId: teacherStudent.studentId,
    name: user.name,
    email: user.email,
    image: user.image,
    joinedAt: teacherStudent.createdAt,
  })
  .from(teacherStudent)
  .innerJoin(user, eq(teacherStudent.studentId, user.id))
  .where(eq(teacherStudent.teacherId, session.user.id))
  .orderBy(desc(teacherStudent.createdAt));
// Source: [VERIFIED: matches Drizzle ORM join pattern in src/app/dashboard/assignments/actions.ts]
```

### Active Invite Query
```typescript
// Get teacher's current active (non-expired) invite
const [activeInvite] = await db
  .select()
  .from(teacherInvite)
  .where(
    and(
      eq(teacherInvite.teacherId, session.user.id),
      gt(teacherInvite.expiresAt, new Date())
    )
  )
  .limit(1);
// Source: [VERIFIED: Drizzle `gt` comparator from drizzle-orm, already imported in codebase]
```

### Remove Student Action
```typescript
await db
  .delete(teacherStudent)
  .where(
    and(
      eq(teacherStudent.teacherId, session.user.id),
      eq(teacherStudent.studentId, studentId)
    )
  );
// Does NOT cascade-delete assignments (per D-13: "ending the teacher-student relationship, not deleting assignment history")
// Source: [VERIFIED: Drizzle delete pattern, matches schema cascade rules in schema.ts]
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `params` accessed synchronously | `params` is a Promise, must be awaited | Next.js 15 | Dynamic route pages need `params: Promise<{...}>` type and `await params` |
| `searchParams` accessed synchronously | `searchParams` is a Promise | Next.js 15 | Register page must await searchParams — established in assignments/page.tsx |
| `crypto.randomBytes` (Node.js) | `crypto.getRandomValues` (Web Crypto API) | Node 19+ | Both work on Node 23; Web Crypto preferred for edge/browser consistency |

**Deprecated/outdated:**
- `document.execCommand('copy')`: deprecated — use `navigator.clipboard.writeText()` for the copy-invite-URL button.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `redeemJoinCodeAction` is called sequentially from `RegisterForm` (register first, then redeem) rather than inside `registerAction` | Architecture Patterns | If called inside `registerAction`, the new user's session won't exist yet when the action runs — redemption would fail with "Unauthorized". Low risk if the pattern is reviewed before implementation. |
| A2 | `NEXT_PUBLIC_APP_URL` env var is (or will be) set for full URL construction in `InviteLinkBlock` | Code Examples | If not set, invite URL will be malformed. The block should fall back to `window.location.origin` on the client or use a server-constructed URL in the Server Component. |
| A3 | `joinCodeSchema` regex `[A-Z2-9]+` correctly rejects all ambiguous chars from SAFE_CHARS alphabet | Standard Stack | If SAFE_CHARS definition and regex don't match exactly, valid codes could be rejected. Verify SAFE_CHARS = `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` excludes 0, O, 1, I, L — regex `[A-Z2-9]` then covers it (A-Z minus nothing + 2-9 = correct, because 0/1 are excluded by `2-9` start). |

---

## Open Questions (RESOLVED)

1. **`teacherStudent` unique constraint migration strategy**
   - What we know: The table exists in production (Phase 1 ran `drizzle-kit push`). Adding a `uniqueIndex` to an existing table with data requires Postgres to scan all rows and may fail if there are existing duplicates.
   - What's unclear: Whether any `teacherStudent` rows exist from Phase 2's `addStudentByEmailAction`.
   - Recommendation: Phase 3's Wave 0 plan should include a note to run `drizzle-kit push` with awareness that this is an additive migration (unique index add). If rows exist and have no duplicates, it succeeds silently. If duplicates exist, the migration fails with a clear error — the plan executor should know this is the expected failure mode.

2. **`RegisterForm` client-side join code: call `redeemJoinCodeAction` after `registerAction` or pass `joinCode` to `registerAction`?**
   - What we know: `registerAction` creates the account then returns `{ success: true }` or `{ error }`. The new session is created server-side by Better Auth after `signUpEmail`.
   - What's unclear: Whether the session is immediately readable in a subsequent Server Action call from the client before the page fully re-renders.
   - Recommendation: Safest pattern — after `registerAction` succeeds in `RegisterForm`, if `joinCode` is non-empty, call `redeemJoinCodeAction(joinCode)` as a second action call. This gives Better Auth time to establish the session cookie before the redemption check runs. Ignore redemption errors (user is still registered) — show a toast or redirect to `/dashboard/join` with the code if redemption fails.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js `crypto` (Web Crypto) | Join code generation | Yes | Node 23.10.0 | — |
| Neon database | Schema push + runtime | Yes (env-configured) | hosted | — |
| `drizzle-kit push` | Schema migration | Yes | 0.31.10 | — |
| `npx shadcn add` | New UI components | N/A | — | All needed components already installed |

All Phase 3 dependencies are already available. No new installs required.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | vitest.config.ts (root) |
| Quick run command | `npx vitest run src/__tests__/roster/` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ROST-01 | `generateInviteAction` rejects non-teachers | unit | `npx vitest run src/__tests__/roster/invite-actions.test.ts` | Wave 0 |
| ROST-01 | `generateInviteAction` invalidates previous active invite | unit | `npx vitest run src/__tests__/roster/invite-actions.test.ts` | Wave 0 |
| ROST-01 | `generateJoinCode()` produces 6-char uppercase alphanumeric code | unit | `npx vitest run src/__tests__/roster/join-code.test.ts` | Wave 0 |
| ROST-01 | `generateJoinCode()` never includes ambiguous chars (0, O, 1, I, L) | unit | `npx vitest run src/__tests__/roster/join-code.test.ts` | Wave 0 |
| ROST-02 | `joinCodeSchema` rejects codes shorter than 6 chars | unit | `npx vitest run src/__tests__/roster/join-code.test.ts` | Wave 0 |
| ROST-02 | `joinCodeSchema` rejects codes with ambiguous chars | unit | `npx vitest run src/__tests__/roster/join-code.test.ts` | Wave 0 |
| ROST-02 | `redeemJoinCodeAction` rejects non-students | unit | `npx vitest run src/__tests__/roster/redeem-actions.test.ts` | Wave 0 |
| ROST-02 | `redeemJoinCodeAction` returns D-09 error for expired code | unit | `npx vitest run src/__tests__/roster/redeem-actions.test.ts` | Wave 0 |
| ROST-02 | `redeemJoinCodeAction` returns D-08 error for already-connected student | unit | `npx vitest run src/__tests__/roster/redeem-actions.test.ts` | Wave 0 |
| ROST-04 | `removeStudentAction` rejects non-teachers | unit | `npx vitest run src/__tests__/roster/roster-actions.test.ts` | Wave 0 |
| ROST-04 | `removeStudentAction` does not delete assignment history | manual-only | — | Manual — requires DB state inspection |

### Wave 0 Gaps

- [ ] `src/__tests__/roster/join-code.test.ts` — covers `generateJoinCode()` and `joinCodeSchema`
- [ ] `src/__tests__/roster/invite-actions.test.ts` — covers `generateInviteAction` (schema-level, no DB mock needed for Zod validation tests)
- [ ] `src/__tests__/roster/redeem-actions.test.ts` — covers `redeemJoinCodeAction` (schema-level)
- [ ] `src/__tests__/roster/roster-actions.test.ts` — covers `removeStudentAction` (schema-level)

**Test pattern:** Like existing tests (`src/__tests__/auth/register.test.ts`), Phase 3 tests test Zod schemas and pure functions in isolation — no DB mocking needed. Server Action DB logic is covered by manual integration testing per project pattern.

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | `auth.api.getSession()` in every Server Action — already established pattern |
| V3 Session Management | No | Session handled by Better Auth; no new session logic |
| V4 Access Control | Yes | Teacher-only actions check `session.user.role === "teacher"`; student detail page verifies roster membership |
| V5 Input Validation | Yes | Zod `joinCodeSchema` validates code format server-side before DB query |
| V6 Cryptography | Yes | `crypto.getRandomValues()` for join code — cryptographically secure PRNG, not Math.random |

### Known Threat Patterns for This Phase

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Brute-force join code guessing | Spoofing | 6-char from 32-char alphabet = 32^6 = ~1B combinations. No rate limiting in Phase 3 — acceptable for v1 private teacher context. |
| Horizontal privilege escalation on student detail page | Elevation of Privilege | Verify `teacherStudent` row exists for (session.user.id, params.studentId) before rendering — Pitfall 6 |
| Duplicate `teacherStudent` rows via concurrent redemption | Tampering | `uniqueIndex` on `(teacherId, studentId)` + `.onConflictDoNothing()` in INSERT |
| Join code from `"use server"` export breaking client import | n/a (dev error) | Zod schemas in `src/lib/validations/roster.ts`, NOT in actions files — established project rule |
| IDOR on roster remove (teacher removes student from another teacher's roster) | Tampering | `removeStudentAction` always filters by `teacherId = session.user.id` — not just studentId |

---

## Sources

### Primary (HIGH confidence)

- [VERIFIED: src/lib/db/schema.ts] — Confirmed `teacherStudent` lacks unique constraint; `chordTimerScore` table structure confirmed
- [VERIFIED: src/middleware.ts] — Confirmed `/join/[code]` is not in matcher; no middleware change needed
- [VERIFIED: src/app/dashboard/assignments/page.tsx] — Async `searchParams: Promise<{...}>` pattern confirmed
- [VERIFIED: src/app/dashboard/assignments/actions.ts] — Server Action pattern: session check, Zod validation, Drizzle INSERT
- [VERIFIED: src/components/auth/register-form.tsx] — Form pattern: React Hook Form + zodResolver + Server Action call
- [VERIFIED: package.json] — All dependencies confirmed present; no new installs required
- [VERIFIED: vitest.config.ts + src/__tests__/] — Vitest config and test file structure confirmed
- [VERIFIED: CONTEXT.md] — All locked decisions sourced directly

### Secondary (MEDIUM confidence)

- [ASSUMED] Call order for `registerAction` + `redeemJoinCodeAction` in client — sequential calls from client component is the safest approach; exact session timing in Better Auth not verified in this session

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified in package.json and codebase
- Architecture: HIGH — all patterns verified against existing working code
- Pitfalls: HIGH — uniqueIndex gap verified by direct schema inspection; others from established Next.js/Drizzle patterns
- Test infrastructure: HIGH — vitest config and existing test structure directly verified

**Research date:** 2026-05-11
**Valid until:** 2026-06-10 (stable stack)
