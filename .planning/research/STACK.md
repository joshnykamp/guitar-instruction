# Technology Stack

**Project:** Guitar Instruction Platform
**Researched:** 2026-05-10
**Confidence:** HIGH (all versions verified against npm registry and Context7 documentation)

---

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Next.js | 16.x (latest: 16.2.6) | Full-stack React framework | App Router gives co-located server/client components; Server Actions eliminate separate API routes for simple mutations; built-in middleware handles auth redirects. Async request APIs in v15+ are stable. |
| React | 19.2.x | UI rendering | React 19 is stable with Next.js 15+. Server Components reduce client bundle for lesson-view pages that are mostly read-only. |
| TypeScript | 6.x | Type safety | Non-negotiable for a SaaS with multi-role auth — type-safe DB queries, API contracts, and role checks prevent entire classes of bugs. |

**Next.js App Router is the right choice here.** The teacher dashboard and student lesson views are mostly server-rendered data displays. Student-interactive tools (chord timer, fretboard) are client components. This split maps cleanly to the App Router's server/client component model.

### Authentication and Authorization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Better Auth | 1.6.x (latest: 1.6.10) | Auth + role system | Framework-agnostic, TypeScript-first, ships with an Organization plugin that handles multi-member structures with custom roles, invitation emails, and access control lists. Avoids third-party auth vendor lock-in while providing everything needed. |
| Better Auth Organization Plugin | (included) | Teacher/student structure | Provides `owner`, `admin`, `member` roles out of the box, plus `createAccessControl` for custom `teacher` and `student` roles. Built-in invitation flow (email with token) handles both teacher-invite and self-registration paths. |

**How to model teacher/student:** Each teacher creates or becomes the owner of an organization (their "studio"). Students are invited as members with a custom `student` role. The `teacher` role maps to `admin` within the org with permissions to create/update lessons. A global `role` field on the user table (`teacher` | `student`) handles cross-org queries (e.g., the chord timer which is available to all logged-in users regardless of org context).

**Do not use Clerk, Auth0, or NextAuth (Auth.js).** Clerk and Auth0 add cost and vendor dependency. Auth.js v5 lacks the built-in organization/invitation primitives Better Auth ships; you'd build them yourself.

### Database

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Neon (serverless Postgres) | hosted | Primary relational database | Serverless Postgres with branching for dev/prod isolation, auto-suspend on free tier, and native HTTP driver optimized for Next.js serverless functions. No connection pool management required. |
| Drizzle ORM | 0.45.x (drizzle-orm) / 0.31.x (drizzle-kit) | Schema definition and queries | TypeScript-first ORM with SQL-like query builder — you write near-SQL without magic. Supports Neon's HTTP driver natively (`drizzle-orm/neon-http`). Supports RLS policies for tenant isolation. Lightweight with no runtime overhead. |
| @neondatabase/serverless | 1.1.x | Neon connection driver | Required for Neon HTTP driver; pairs directly with `drizzle-orm/neon-http`. |

**Time-series for chord timer scores:** Standard Postgres with a `practice_sessions` table (`user_id`, `created_at`, `chord_a`, `chord_b`, `score`) is sufficient. This is not high-frequency IoT data — it's a few rows per practice session. No separate time-series database (InfluxDB, TimescaleDB) is needed. Drizzle's `sql<>` tagged template handles any aggregate queries (rolling averages, personal bests) directly.

**Multi-tenant data isolation strategy:** Use a `teacher_id` or `organization_id` foreign key on all tenant-scoped tables (lessons, assignments, student-teacher relationships). Every query filters by this FK. Drizzle's `withRLS()` enables Postgres Row-Level Security as an additional enforcement layer if needed. This is simpler than separate schemas per tenant, appropriate for this scale.

**Do not use Prisma.** Prisma's generated client adds a heavy abstraction and slow cold starts in serverless environments. Drizzle is 10x smaller and faster to initialize in a Next.js serverless function.

### File Storage

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| UploadThing | 7.7.x | Tab images, PDFs, file uploads | TypeScript-native file upload service built for Next.js. Handles authentication in middleware (you return user metadata; UploadThing enforces it), stores files on their CDN, and returns persistent URLs. No S3 bucket management required. Free tier supports the project's initial scale. |

**How it works for tabs:** Define a `FileRoute` with accepted types (`image`, `pdf`) and max size. Middleware authenticates the upload against Better Auth session. `onUploadComplete` saves the URL to the database. UploadThing's client component handles progress UI automatically.

**Do not use raw S3 or Cloudflare R2 directly.** Both require presigned URL generation, CORS configuration, and bucket IAM policies — significant boilerplate with no benefit at this scale.

### Frontend UI

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Tailwind CSS | 4.3.x | Utility-first styling | v4 uses native CSS cascade layers, is faster to build, and the dark mode story is simpler: set `class="dark"` on `<html>` and use `dark:` variants everywhere. No separate `tailwind.config.ts` dark mode configuration needed in v4. |
| shadcn/ui | current (CLI-installed) | Component primitives | Not an npm package — components are copied into your codebase. Built on Radix UI for accessibility and Tailwind for styling. Has a dark theme by default. Gives full ownership of component code. Covers all needed primitives: Dialog, Table, Tabs, Form, etc. |
| next-themes | 0.4.x | Dark mode persistence | Thin wrapper that persists the `dark` class to `<html>` and avoids flash-of-wrong-theme on page load. Works with shadcn/ui's dark mode setup. Set `defaultTheme="dark"` — the project requires dark mode throughout. |
| lucide-react | 1.14.x | Icons | Ships as individual tree-shakeable imports. Already used by shadcn/ui internally. No icon font download required. |

### Interactive Tools (Chord Timer + Fretboard)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| react-konva | 19.2.x | Chord diagram grid, fretboard canvas | Konva is the leading HTML5 Canvas framework for React. It provides a declarative React API (`Stage`, `Layer`, `Rect`, `Text`, `Circle`, `Line`) over the native Canvas API. Handles click events natively, making fretboard note reveals and quiz interactions straightforward. Uses the same versioning as React (19.x). |
| konva | 10.3.x | Core Konva runtime (peer dep) | Required peer dependency for react-konva. |

**Why canvas over SVG for the fretboard tool:** The fretboard has 6 strings x 24 frets = 144 interactive cells, each with click-to-reveal and quiz-mode state. Canvas with Konva performs better than 144 SVG DOM nodes because Konva batches redraws to a single bitmap. For the simpler chord grid diagram (a 4x6 grid showing finger positions), either works — Konva is the right choice since you already have it for the fretboard.

**Do not use D3.js.** D3 is designed for data-driven SVG manipulation, not interactive grid tools. Its learning curve is steep and it fights React's state model. Konva and React state are sufficient.

**Do not use Fabric.js.** Fabric is photo/drawing-tool oriented (paths, free drawing). Konva's shape primitives and event model are a better fit for structured diagrams.

### Server State and Forms

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| TanStack Query (React Query) | 5.100.x | Client-side data fetching and cache | For client components that need to read/mutate data (chord timer score saving, fretboard quiz results). Handles loading/error states, background refetching, and optimistic updates. Pairs with Server Actions for mutations or Route Handlers for reads. |
| Zustand | 5.0.x | Local UI state | For chord timer's in-session state (current chord pair, timer running, live count). These are UI-only states that don't need server persistence until the session ends. Simpler than Context for this scope. |
| React Hook Form | 7.75.x | Form state and validation | Uncontrolled form management with minimal re-renders. Used for lesson creation forms (multi-field, multi-step). |
| Zod | 4.4.x | Schema validation | Validate form inputs on the client and server. Pairs with React Hook Form via `@hookform/resolvers/zod`. Define a schema once, use it in both Server Actions and forms. |

**Server Actions vs Route Handlers:** Use Server Actions for mutations (create lesson, save score, mark complete) because they co-locate with the Server Component data-fetching path. Use Route Handlers only for webhook endpoints (e.g., UploadThing callback).

### Email

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Resend | 6.12.x | Transactional email sending | Simple API, reliable deliverability, generous free tier (3,000 emails/month). Better Auth's invitation system accepts a `sendInvitationEmail` callback — wire it to Resend. |
| @react-email/components | 1.0.x | Email templates | Build invitation and welcome emails as React components. Renders to HTML/text. Pairs naturally with Resend. |

### Toolchain

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Biome | latest | Linting + formatting | Single tool replaces ESLint + Prettier. Faster, zero config for TypeScript/React projects. |
| Vitest | latest | Unit + integration tests | Native ESM support, compatible with React Testing Library, fast. Use for testing utility functions (chord diagram logic, fretboard note calculation) and Server Action logic. |

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Auth | Better Auth | Clerk | Vendor lock-in, cost at scale, more than needed for teacher/student model |
| Auth | Better Auth | Auth.js (NextAuth v5) | No built-in organization/invitation system; would require building role management from scratch |
| Database | Neon + Drizzle | Supabase + Prisma | Supabase adds auth/realtime overhead not needed here; Prisma slow in serverless cold starts |
| Database | Neon + Drizzle | PlanetScale (MySQL) + Drizzle | MySQL lacks some Postgres features used for RLS; PlanetScale removed free tier |
| File Storage | UploadThing | Raw S3/R2 | Significant boilerplate for presigned URLs, CORS, IAM; no benefit at this scale |
| Canvas | react-konva | SVG (raw JSX) | 144+ SVG DOM nodes for fretboard degrades performance; no built-in event model as clean |
| Canvas | react-konva | D3.js | Wrong paradigm (data viz SVG vs interactive canvas grid); fights React state model |
| Canvas | react-konva | Fabric.js | Photo/drawing oriented; heavier than needed |
| UI Components | shadcn/ui | Chakra UI, MUI | Both use CSS-in-JS runtime, which adds overhead and complicates dark mode with Tailwind |
| State (UI) | Zustand | Redux Toolkit | Far more boilerplate for simple timer state; Redux is overkill for this feature surface |
| State (server) | TanStack Query | SWR | TanStack Query has superior devtools, mutation handling, and TypeScript support |
| Email | Resend | SendGrid | Resend has better DX, cleaner API, better free tier for a new SaaS |

---

## Installation

```bash
# Core
npm install next react react-dom typescript

# Auth
npm install better-auth

# Database
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit

# File uploads
npm install uploadthing

# UI
npm install tailwindcss @tailwindcss/vite next-themes lucide-react
# shadcn/ui: installed via CLI, not npm
npx shadcn@latest init

# Canvas / interactive tools
npm install konva react-konva

# Server state + forms
npm install @tanstack/react-query zustand react-hook-form zod @hookform/resolvers

# Email
npm install resend @react-email/components

# Dev toolchain
npm install -D biome vitest @vitejs/plugin-react @testing-library/react
```

---

## Key Configuration Notes

**Dark mode (hard requirement):** With Tailwind v4, add `dark` variant to config and use `next-themes` with `defaultTheme="dark"` and `forcedTheme="dark"` if you want to lock it. shadcn/ui components use `dark:` variants natively.

**Multi-tenant query pattern:** Every Drizzle query on tenant-scoped data must include a `.where(eq(table.teacherId, session.user.id))` clause. Create a `withTeacher(db, teacherId)` helper that wraps queries with this filter to enforce it consistently. Do not rely solely on RLS for this — apply the filter in application code as well.

**Chord timer progress data schema (sketch):**
```typescript
export const practiceScores = pgTable('practice_scores', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  chordA: varchar('chord_a', { length: 32 }).notNull(),
  chordB: varchar('chord_b', { length: 32 }).notNull(),
  score: integer('score').notNull(),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});
```
Progress queries (best score, last 10 sessions, trend) are plain SQL aggregates — no time-series database needed.

**react-konva fretboard pattern:** Represent the fretboard as a 2D array of note state objects in Zustand (or `useState` for stateless explore mode). Map over strings and frets to render `Rect` (cell background) + `Text` (note name) Konva shapes. Click handler toggles `revealed` state. This avoids any canvas imperative mutation.

---

## Sources

- Next.js 15 release blog: https://nextjs.org/blog/next-15 (October 2024, verified)
- Better Auth organization plugin: https://better-auth.com/docs/plugins/organization (verified via Context7 /better-auth/better-auth)
- Drizzle ORM RLS docs: https://orm.drizzle.team/docs/rls (verified via Context7 /drizzle-team/drizzle-orm-docs)
- Neon + Drizzle setup: https://neon.com/docs/guides/drizzle (verified via Context7 /websites/neon)
- UploadThing Next.js guide: verified via Context7 /pingdotgg/uploadthing
- react-konva event delegation: verified via Context7 /konvajs/site
- shadcn/ui dark mode: verified via Context7 /websites/ui_shadcn
- All package versions verified against npm registry (2026-05-10)
