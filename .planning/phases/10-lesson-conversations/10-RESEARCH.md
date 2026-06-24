# Phase 10: Lesson Conversations - Research

**Researched:** 2026-06-24
**Domain:** Threaded Q&A on assignments — Drizzle schema, Server Actions, Resend email, shadcn/ui components
**Confidence:** HIGH

## Summary

Phase 10 adds per-assignment Q&A threads. A student posts a text question; the teacher sees an inbox badge, clicks into the lesson, and replies with text and/or a YouTube video link. No real-time delivery is required — this is an async threaded message board scoped to one assignment at a time.

All libraries needed are already installed: Drizzle ORM (schema + queries), Resend (email), Zod (validation), React Hook Form, TanStack Query, and shadcn/ui. The only optional new package is `@react-email/components`, and the existing precedent in `auth.ts` shows the project sends plain-text emails. Following that pattern avoids adding a new dependency.

The hardest constraint is CONV-05 (thread scoping): only the teacher who owns the lesson and the specific student whose assignment it is may read or write to a thread. Every query and action must enforce this double-scope check — the same IDOR prevention pattern used throughout the codebase (WHERE assignment.teacherId = session.user.id AND assignment.studentId = studentId).

**Primary recommendation:** Add two new tables (`conversationMessage`) to the schema, expose the thread UI as a new section below the lesson content on `/dashboard/lessons/[id]`, and send teacher notification email from a Server Action using the plain-text Resend pattern from `auth.ts`.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CONV-01 | Student can post a text question on a lesson assigned to them | New `conversationMessage` table + Server Action scoped to assignment ownership |
| CONV-02 | Teacher receives an email notification when a student posts a question | Fire-and-forget Resend call in the post-question Server Action; plain-text matches existing `auth.ts` pattern |
| CONV-03 | Teacher can reply to a student question with text and/or a YouTube video link | Same Server Action pattern with `type` field: `text` or `youtube`; `YouTubeEmbed` component already exists |
| CONV-04 | Student and teacher can both view the full conversation thread for a lesson | Server Component thread view on lesson detail page; both roles handled via same component, guarded by existing role checks |
| CONV-05 | Threads scoped per assignment — only lesson owner and assigned student can see | WHERE clause on `assignment` table joining `conversationMessage` to ensure both teacherId and studentId match session |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Thread persistence | Database / Storage | — | `conversationMessage` rows in Neon Postgres via Drizzle |
| Post question / reply | API / Backend | — | Server Actions with auth + assignment-ownership check |
| Thread display | Frontend Server (SSR) | Browser / Client | Server Component renders messages; textarea + submit button are client island |
| Teacher email notification | API / Backend | — | Fire-and-forget Resend call inside the post-question Server Action |
| YouTube link validation/embed | API / Backend | Browser / Client | Server validates videoId; existing `YouTubeEmbed` component renders on client |
| Scope guard (CONV-05) | API / Backend | — | JOIN on `assignment` with both teacherId and studentId guards every read/write |

## Standard Stack

### Core (already installed — no new installs needed for most of this phase)

| Library | Installed Version | Purpose | Why |
|---------|------------------|---------|-----|
| drizzle-orm | 0.45.2 | New `conversationMessage` table + queries | Already the project ORM [VERIFIED: npm registry] |
| resend | 6.12.3 | Teacher notification email | Already wired in `src/lib/auth.ts` [VERIFIED: npm registry] |
| zod | 4.4.3 | Validate question/reply input | Already the project validator [VERIFIED: npm registry] |
| react-hook-form | 7.75.0 | Question and reply forms | Already the project form library [VERIFIED: npm registry] |
| @hookform/resolvers | 5.2.2 | Zod + RHF bridge | Already installed [VERIFIED: npm registry] |
| @tanstack/react-query | 5.100.10 | Client-side mutations (post question, post reply) | Already installed; matches `MarkCompleteButton` pattern [VERIFIED: npm registry] |

### Optional (skip unless needed)

| Library | npm Version | Purpose | Decision |
|---------|-------------|---------|----------|
| @react-email/components | 1.0.12 | Styled HTML email template | NOT needed — existing project uses `text:` plain-text Resend. Adding this package just for one notification email adds complexity. Use `text:` plain-text matching `auth.ts`. [VERIFIED: npm registry] |

**Installation:** No new packages required. All dependencies already in `package.json`.

## Package Legitimacy Audit

> No new packages are installed in this phase. All required libraries are already present in `package.json` and `node_modules`. Package legitimacy gate is N/A.

| Package | Registry | Status | Disposition |
|---------|----------|--------|-------------|
| drizzle-orm@0.45.2 | npm | Already installed, well-established | Approved |
| resend@6.12.3 | npm | Already installed, official Resend SDK | Approved |
| zod@4.4.3 | npm | Already installed, well-established | Approved |
| react-hook-form@7.75.0 | npm | Already installed | Approved |
| @tanstack/react-query@5.100.10 | npm | Already installed | Approved |

**Packages removed due to slopcheck [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

*slopcheck was unavailable at research time, but all packages above are pre-installed in the project and carry full VERIFIED status from prior phases.*

## Architecture Patterns

### System Architecture Diagram

```
Student browser                Teacher browser
      |                               |
  POST /dashboard/actions             |
  postQuestionAction()          GET /dashboard/lessons/[id]
      |                               |
      v                               v
  [Server Action]              [Server Component]
  auth check                   auth check (role=teacher)
  assignment ownership         assignment ownership WHERE
  WHERE assignment.studentId   assignment.teacherId = session.id
  = session.id                 AND assignment.lessonId = id
      |                               |
      v                               v
  INSERT conversationMessage   SELECT conversationMessage
  (type='text', authorId=student)  JOIN assignment ON
      |                         assignment.id = msg.assignmentId
      v                               |
  Resend.emails.send()          render thread (messages)
  (fire and forget)                   |
  to teacher email              YouTubeEmbed if type='youtube'
      |
  revalidatePath(lesson page)
```

### Recommended Project Structure

```
src/
├── app/dashboard/lessons/
│   ├── [id]/
│   │   └── page.tsx               # extend: add ConversationThread below lesson content
├── app/dashboard/conversations/
│   └── actions.ts                 # postQuestionAction, postReplyAction
├── components/conversations/
│   ├── conversation-thread.tsx    # Server Component: renders message list
│   └── post-message-form.tsx      # Client Component: textarea + submit
├── lib/
│   ├── db/schema.ts               # extend: conversationMessage table
│   └── validations/
│       └── conversation.ts        # Zod schemas (plain file, NOT "use server")
└── __tests__/conversations/
    └── conversation-schema.test.ts  # schema validation unit tests
```

### Pattern 1: Single-table Threaded Messages (Flat Thread)

**What:** All messages for an assignment stored in one table, ordered by `createdAt`. No parent/reply relationship needed — the Q&A is inherently flat (question, then teacher reply, then student follow-up, etc.).

**When to use:** When thread depth is always shallow (1-2 levels), no nesting required, and CONV-05 mandates strict 2-party isolation per assignment.

**Schema:**

```typescript
// Source: codebase pattern from src/lib/db/schema.ts
export const conversationMessage = pgTable("conversation_message", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id")
    .notNull()
    .references(() => assignment.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  // 'text' | 'youtube'
  type: text("type").notNull(),
  // text content for type='text', YouTube videoId for type='youtube'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("conv_msg_assignment_idx").on(table.assignmentId),
  index("conv_msg_author_idx").on(table.authorId),
]);
```

**Why flat (not parent/reply FK):** CONV-03 says teacher replies to "a question" but does not require quoted replies or nested threads. A flat chronological list is simpler, matches the phase scope, and avoids recursive query complexity.

### Pattern 2: Assignment-Scoped IDOR Guard (matches codebase pattern)

**What:** Before any read or write to `conversationMessage`, verify the session user is either the assignment's `teacherId` or `studentId`.

**Example — Server Action guard (matches `markCompleteAction` and `assignLessonAction` patterns):**

```typescript
// Source: pattern from src/app/dashboard/actions.ts
const [assignmentRow] = await db
  .select()
  .from(assignment)
  .where(
    and(
      eq(assignment.id, assignmentId),
      // Accept the row only if the session user is the teacher OR the student
      // Use or() with both conditions
    )
  )
  .limit(1);
```

Concrete implementation for post-question (student path):

```typescript
// Student: session.user must be the assignment's studentId
const [assignmentRow] = await db
  .select({ teacherId: assignment.teacherId })
  .from(assignment)
  .where(
    and(
      eq(assignment.id, assignmentId),
      eq(assignment.studentId, session.user.id)
    )
  )
  .limit(1);
if (!assignmentRow) return { error: "Assignment not found" };
```

Concrete implementation for read (both roles):

```typescript
// Either teacher or student may read — use or()
import { or } from "drizzle-orm";

const [assignmentRow] = await db
  .select()
  .from(assignment)
  .where(
    and(
      eq(assignment.id, assignmentId),
      or(
        eq(assignment.teacherId, session.user.id),
        eq(assignment.studentId, session.user.id)
      )
    )
  )
  .limit(1);
```

### Pattern 3: Fire-and-Forget Resend Notification (matches `auth.ts`)

**What:** Send teacher notification email without awaiting, so a slow email delivery doesn't block the student's action response.

```typescript
// Source: src/lib/auth.ts sendResetPassword callback
// Dev bypass: if RESEND_API_KEY === "placeholder", log to console instead
if (process.env.RESEND_API_KEY === "placeholder") {
  console.log(`[DEV] New question from ${studentName} on lesson: ${lessonTitle}`);
} else {
  void resend.emails.send({
    from: "Guitar Instruction <noreply@yourdomain.com>",
    to: teacherEmail,
    subject: `New question on "${lessonTitle}"`,
    text: `${studentName} posted a question on the lesson "${lessonTitle}".\n\nReply here: ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/lessons/${lessonId}`,
  });
}
```

**Note:** The Resend instance is already created in `src/lib/auth.ts`. Create a shared `src/lib/email.ts` (or `src/lib/resend.ts`) that exports a singleton `resend` instance so actions can import it without creating a new Resend instance per call. [ASSUMED — current project has no shared email module; verify whether exporting from auth.ts is acceptable or a separate file is preferred.]

### Pattern 4: Zod Schemas in Plain Files (not "use server")

The codebase has a documented convention (Memory: `feedback_use_server_exports.md`): Zod schemas must NOT be exported from "use server" files because `zodResolver` runs on the client and cannot import from server-only modules.

```typescript
// src/lib/validations/conversation.ts  ← plain file, no "use server"
import { z } from "zod";

export const postMessageSchema = z.object({
  assignmentId: z.string().min(1),
  content: z.string().min(1, "Message cannot be empty").max(2000),
  type: z.enum(["text", "youtube"]),
});
```

### Pattern 5: YouTube Validation in Reply (reuse existing utility)

The `extractYouTubeVideoId` helper in `src/lib/validations/lesson.ts` already handles both YouTube URL formats. For teacher replies of `type='youtube'`, use it in the Server Action to extract the videoId before storing, and store the raw videoId (not the full URL) — matching how lessons store YouTube videoIds.

The existing `YouTubeEmbed` component in `src/components/lessons/youtube-embed.tsx` already validates and renders a videoId. Reuse it directly in the conversation thread renderer.

### Anti-Patterns to Avoid

- **Separate thread route (e.g., /dashboard/conversations/[id]):** The thread belongs to a lesson assignment. Surface it inside the existing lesson detail page to avoid context-switching. The lesson context (title, content) is visible alongside the Q&A.
- **Real-time polling:** Out of scope per phase constraints. No `setInterval`, no WebSocket, no SWR revalidation intervals. Async page reload is sufficient.
- **Storing full YouTube URL in `content`:** Store the extracted 11-char videoId, matching the `lessonSection` convention. Reject messages where `extractYouTubeVideoId` returns null.
- **Exporting Zod schemas from `actions.ts`:** Violates the documented project convention — schemas belong in `src/lib/validations/conversation.ts`.
- **Awaiting the Resend call:** Matches the existing `auth.ts` pattern — fire-and-forget with `void`. Awaiting blocks the student and leaks timing information about delivery latency.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| YouTube URL parsing | Custom regex | `extractYouTubeVideoId()` from `src/lib/validations/lesson.ts` | Already tested; handles both URL formats |
| YouTube embed rendering | Raw `<iframe>` | `YouTubeEmbed` from `src/components/lessons/youtube-embed.tsx` | Already validates videoId, has aspect-ratio wrapper |
| Email delivery | SMTP config | Resend via `src/lib/auth.ts` singleton | Already configured with API key and from-address |
| Form state | useState per field | React Hook Form + `@hookform/resolvers/zod` | Matches every other form in the codebase |
| IDOR guard | Ad-hoc session checks | `assignment` table double-scope WHERE | Every existing action in the codebase uses this pattern |

**Key insight:** This phase is almost entirely composition of existing patterns. The only genuinely new work is the schema table, the two Server Actions, the email call, and the thread UI component.

## Common Pitfalls

### Pitfall 1: IDOR on Thread Reads (CONV-05 violation)

**What goes wrong:** A student directly fetches `/dashboard/lessons/[id]` for a lesson they are NOT assigned to, and the thread query returns messages from another student's assignment.

**Why it happens:** The thread query joins on `lessonId` alone instead of `assignmentId` scoped to the requesting user.

**How to avoid:** Never query `conversationMessage` directly by `lessonId`. Always join through `assignment` with `AND (assignment.teacherId = session.id OR assignment.studentId = session.id)`.

**Warning signs:** Thread query has no reference to `session.user.id` in its WHERE clause.

### Pitfall 2: Awaiting Resend in Server Action

**What goes wrong:** Email delivery takes 1-3 seconds; the student's form submit hangs until the email is dispatched.

**Why it happens:** Forgetting `void` prefix, or `await`-ing the Resend call.

**How to avoid:** Use `void resend.emails.send(...)` — matches the project's existing pattern in `auth.ts`.

### Pitfall 3: Exporting Zod Schema from "use server" File

**What goes wrong:** `zodResolver(postMessageSchema)` crashes at runtime because Next.js marks the entire module server-only when `"use server"` is at the top.

**Why it happens:** Placing the schema definition inside `actions.ts`.

**How to avoid:** Schemas always go in `src/lib/validations/conversation.ts` (no "use server" directive). Actions import from validations; client forms also import from validations.

### Pitfall 4: Storing Full YouTube URL Instead of videoId

**What goes wrong:** `YouTubeEmbed` receives a full URL string and fails its `VALID_VIDEO_ID` regex test, rendering "Invalid video ID."

**Why it happens:** Saving `content` as the raw URL the teacher pasted, not the extracted videoId.

**How to avoid:** In the `postReplyAction`, call `extractYouTubeVideoId(content)` and reject if null; store the videoId only.

### Pitfall 5: Flat Textarea Not Hooked to React Hook Form

**What goes wrong:** Large textarea with uncontrolled state — no submission feedback, no error messages, no disabled state during pending mutation.

**Why it happens:** Quick "just use a textarea + button" shortcut.

**How to avoid:** Always use React Hook Form + `useMutation` (TanStack Query) for interactive forms. Match the pattern in `src/components/auth/login-form.tsx` or `change-password-form.tsx`.

### Pitfall 6: Thread Not Showing After Post (stale cache)

**What goes wrong:** Student posts question; page doesn't show the new message.

**Why it happens:** `revalidatePath` not called after insert, or called with wrong path.

**How to avoid:** Call `revalidatePath(\`/dashboard/lessons/${lessonId}\`)` after every insert in conversation actions. Match `updateLessonAction` pattern.

## Code Examples

### Schema Addition

```typescript
// Source: codebase pattern, src/lib/db/schema.ts
export const conversationMessage = pgTable("conversation_message", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id")
    .notNull()
    .references(() => assignment.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text("type").notNull(),      // 'text' | 'youtube'
  content: text("content").notNull(), // message text or YouTube videoId
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("conv_msg_assignment_idx").on(table.assignmentId),
  index("conv_msg_author_idx").on(table.authorId),
]);
```

### Thread Query (Server Component, both roles)

```typescript
// Source: pattern from src/app/dashboard/students/[studentId]/page.tsx
import { or } from "drizzle-orm";

// Step 1: verify access
const [assignmentRow] = await db
  .select({ id: assignment.id, teacherId: assignment.teacherId, studentId: assignment.studentId })
  .from(assignment)
  .where(
    and(
      eq(assignment.id, assignmentId),
      or(
        eq(assignment.teacherId, session.user.id),
        eq(assignment.studentId, session.user.id)
      )
    )
  )
  .limit(1);

if (!assignmentRow) notFound();

// Step 2: fetch messages with author names
const messages = await db
  .select({
    id: conversationMessage.id,
    type: conversationMessage.type,
    content: conversationMessage.content,
    createdAt: conversationMessage.createdAt,
    authorId: conversationMessage.authorId,
    authorName: user.name,
  })
  .from(conversationMessage)
  .leftJoin(user, eq(conversationMessage.authorId, user.id))
  .where(eq(conversationMessage.assignmentId, assignmentId))
  .orderBy(asc(conversationMessage.createdAt));
```

### Post Question Action (student)

```typescript
// Source: pattern from src/app/dashboard/actions.ts markCompleteAction
"use server";

export async function postQuestionAction(
  assignmentId: string,
  content: string,
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || session.user.role !== "student") {
    return { error: "Unauthorized" };
  }

  const parsed = postMessageSchema.safeParse({ assignmentId, content, type: "text" });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // IDOR: verify student is the assignee
  const [assignmentRow] = await db
    .select({ teacherId: assignment.teacherId, lessonId: assignment.lessonId })
    .from(assignment)
    .where(
      and(
        eq(assignment.id, parsed.data.assignmentId),
        eq(assignment.studentId, session.user.id)
      )
    )
    .limit(1);

  if (!assignmentRow) return { error: "Assignment not found" };

  await db.insert(conversationMessage).values({
    id: crypto.randomUUID(),
    assignmentId: parsed.data.assignmentId,
    authorId: session.user.id,
    type: "text",
    content: parsed.data.content,
  });

  // Fetch teacher email for notification
  const [teacherRow] = await db
    .select({ email: user.email, name: user.name })
    .from(user)
    .where(eq(user.id, assignmentRow.teacherId))
    .limit(1);

  // Fire-and-forget email notification (matches auth.ts pattern)
  if (teacherRow && process.env.RESEND_API_KEY !== "placeholder") {
    void resend.emails.send({
      from: "Guitar Instruction <noreply@yourdomain.com>",
      to: teacherRow.email,
      subject: `New question from ${session.user.name ?? "a student"}`,
      text: `A student posted a question on one of your lessons.\n\nView it here: ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/lessons/${assignmentRow.lessonId}`,
    });
  } else if (process.env.RESEND_API_KEY === "placeholder") {
    console.log(`[DEV] Notification to ${teacherRow?.email}: new question on lesson ${assignmentRow.lessonId}`);
  }

  revalidatePath(`/dashboard/lessons/${assignmentRow.lessonId}`);
  return { success: true };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| SSE / WebSocket for chat | Server Action + page revalidation | N/A (never needed here) | Async Q&A with `revalidatePath` is simpler and matches project constraints |
| Prisma $transaction | Drizzle `db.transaction(tx => ...)` | Phase 2 | Match existing update/delete pattern |
| `@react-email/components` for all emails | Plain `text:` field in Resend | Phase 1 (auth.ts) | No new dependency for single notification email |

**Deprecated/outdated in this project context:**
- Polling with `setInterval`: explicitly out of scope (no real-time requirement)
- Separate `/conversations` route: anti-pattern for this feature — thread belongs inside the lesson

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A shared `resend` singleton should be extracted to `src/lib/resend.ts` (or similar) so Server Actions can import it without re-creating the instance | Code Examples, Pattern 3 | If auth.ts pattern is preferred (no shared module), the action would need its own `new Resend(...)` call — minor duplication, not a bug |
| A2 | Flat chronological thread (no parent/reply FK) satisfies CONV-03 and CONV-04 — no nested threading required | Architecture Patterns | If product wants nested quotes/replies, schema needs a `parentId` FK column; planning assumption is flat |
| A3 | `drizzle-kit push` (not `drizzle-kit migrate`) is the project's schema sync mechanism | Environment Availability | Project has `npm run migrate` script which calls `drizzle-kit migrate`, but no migration files exist — previous plans (Phase 03 PLAN.md) confirm push is used; if migrate is expected, a generate step is needed first |
| A4 | Conversation thread UI renders inside the existing lesson detail page (`/dashboard/lessons/[id]/page.tsx`) as a new section below the content | Architecture Patterns | If product wants a separate page/route, routing and nav changes are needed |

## Open Questions

1. **Where does the Resend singleton live?**
   - What we know: `auth.ts` creates `new Resend(process.env.RESEND_API_KEY)` locally. No shared email module exists.
   - What's unclear: Should actions import a shared instance or create their own?
   - Recommendation: Extract to `src/lib/resend.ts` (exports `resend`) and have both `auth.ts` and the new conversation action import from it. One line change to `auth.ts`.

2. **Should the lesson detail page show the conversation inline or behind a tab?**
   - What we know: The lesson detail page uses shadcn `Tabs` for section types (Notes, Video, Tab, Goals). The conversation is not a section type.
   - What's unclear: Does the teacher/student want conversations interleaved with lesson content, or below it?
   - Recommendation: Render the conversation thread as a separate block BELOW the tabbed content, with a `Separator` divider. This keeps lessons and Q&A conceptually separate without adding a new tab trigger.

3. **Message length limit?**
   - What we know: Zod `max(2000)` is a reasonable upper bound.
   - What's unclear: No product spec given.
   - Recommendation: Use `max(2000)` for text messages; YouTube replies have no text body (videoId only).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Neon Postgres (DATABASE_URL) | conversationMessage table | [ASSUMED] ✓ | — | — |
| RESEND_API_KEY | CONV-02 notification email | ✓ (placeholder supported) | 6.14.0 | Dev: console.log pattern (already in auth.ts) |
| NEXT_PUBLIC_APP_URL | Email link back to lesson | ✓ (in .env.local) | — | Omit link from email text |

**Missing dependencies with no fallback:** none
**Missing dependencies with fallback:** RESEND_API_KEY placeholder — dev console.log pattern already established in `auth.ts`

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (project root) |
| Quick run command | `npm test` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CONV-01 | `postMessageSchema` rejects empty content | unit | `npm test -- conversation-schema` | ❌ Wave 0 |
| CONV-01 | `postMessageSchema` rejects empty assignmentId | unit | `npm test -- conversation-schema` | ❌ Wave 0 |
| CONV-01 | `postMessageSchema` accepts valid text message | unit | `npm test -- conversation-schema` | ❌ Wave 0 |
| CONV-03 | `postMessageSchema` accepts type='youtube' | unit | `npm test -- conversation-schema` | ❌ Wave 0 |
| CONV-03 | YouTube videoId stored (not full URL) — via `extractYouTubeVideoId` | unit | `npm test -- youtube` | ✅ existing |
| CONV-05 | Schema: thread scoping enforced in action — integration-level | manual | manual walkthrough | ❌ Wave 0 stub |

### Sampling Rate

- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/__tests__/conversations/conversation-schema.test.ts` — covers CONV-01, CONV-03
- [ ] Action stub test file: `src/__tests__/conversations/conversation-actions.test.ts` — covers CONV-02, CONV-05 (todo stubs)

*(No new test framework install needed — Vitest already configured)*

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | `auth.api.getSession()` at every action entry — established pattern |
| V3 Session Management | no | Session management handled by Better Auth |
| V4 Access Control | yes | Assignment double-scope WHERE (teacherId OR studentId = session.user.id) — CONV-05 |
| V5 Input Validation | yes | Zod `postMessageSchema` on all inputs |
| V6 Cryptography | no | No new crypto needs; IDs via `crypto.randomUUID()` |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| IDOR — student reads another student's thread | Information Disclosure | WHERE on `assignment` with `session.user.id` scoped to `studentId` |
| IDOR — student posts to assignment they don't own | Tampering | Same scope check in `postQuestionAction` |
| YouTube URL injection into iframe src | Tampering | `extractYouTubeVideoId` + `VALID_VIDEO_ID` regex on render (already in `YouTubeEmbed`) |
| Teacher notification email enumeration | Information Disclosure | Email only sent server-side; teacher email never exposed to student client |
| Oversized message payload | Denial of Service | Zod `max(2000)` on content field |

## Sources

### Primary (HIGH confidence)

- Codebase: `src/lib/db/schema.ts` — verified table structure, FK patterns, index conventions
- Codebase: `src/app/dashboard/actions.ts` — markCompleteAction pattern (auth check, IDOR guard, onConflictDoNothing, revalidatePath)
- Codebase: `src/lib/auth.ts` — Resend fire-and-forget pattern, dev placeholder bypass
- Codebase: `src/lib/validations/lesson.ts` — Zod schema in plain file convention, extractYouTubeVideoId
- Codebase: `src/components/lessons/youtube-embed.tsx` — YouTubeEmbed component reuse
- Codebase: `src/__tests__/lessons/lesson-schema.test.ts` — test structure and import pattern
- npm registry: drizzle-orm@0.45.2, resend@6.14.0, @react-email/components@1.0.12 — all verified

### Secondary (MEDIUM confidence)

- Phase 03 PLAN.md confirms `drizzle-kit push` (not generate+migrate) is the schema sync mechanism
- Memory index: `feedback_use_server_exports.md` — Zod schemas must not be in "use server" files

### Tertiary (LOW confidence)

- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already installed in the project
- Architecture: HIGH — follows established codebase patterns verified directly
- Pitfalls: HIGH — derived from documented decisions and memory feedback, verified against codebase code
- Schema design: HIGH — matches existing `pgTable` patterns in `schema.ts`
- Email pattern: HIGH — `auth.ts` is the canonical example, directly readable

**Research date:** 2026-06-24
**Valid until:** 2026-07-24 (stable stack — no fast-moving dependencies)
