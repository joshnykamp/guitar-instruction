## Project

**Guitar Instruction Platform**

A web-based platform for guitar teachers to manage students and share structured lesson content — notes, YouTube videos, tabs, and practice goals. Students get accounts through teacher invite or self-registration, and the platform includes interactive learning tools (chord change timer, fretboard explorer/quiz) available to all logged-in users.

**Core Value:** A teacher can share a complete, structured lesson with a student in one place — video, tab, notes, and practice goals — and track whether the student engaged with it.

### Constraints

- **Platform**: Browser-only in v1
- **Video**: No video hosting — YouTube embeds only (keeps storage costs and complexity low)
- **Monetization**: None in v1 — no billing infrastructure needed
- **Theme**: Dark mode throughout (this is a hard requirement, not a preference)

## Technology Stack
### Core Framework
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Next.js | 16.x (latest: 16.2.6) | Full-stack React framework | App Router gives co-located server/client components; Server Actions eliminate separate API routes for simple mutations; built-in middleware handles auth redirects. Async request APIs in v15+ are stable. |
| React | 19.2.x | UI rendering | React 19 is stable with Next.js 15+. Server Components reduce client bundle for lesson-view pages that are mostly read-only. |
| TypeScript | 6.x | Type safety | Non-negotiable for a SaaS with multi-role auth — type-safe DB queries, API contracts, and role checks prevent entire classes of bugs. |
### Authentication and Authorization
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Better Auth | 1.6.x (latest: 1.6.10) | Auth + role system | Framework-agnostic, TypeScript-first, ships with an Organization plugin that handles multi-member structures with custom roles, invitation emails, and access control lists. Avoids third-party auth vendor lock-in while providing everything needed. |
| Better Auth Organization Plugin | (included) | Teacher/student structure | Provides `owner`, `admin`, `member` roles out of the box, plus `createAccessControl` for custom `teacher` and `student` roles. Built-in invitation flow (email with token) handles both teacher-invite and self-registration paths. |
### Database
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Neon (serverless Postgres) | hosted | Primary relational database | Serverless Postgres with branching for dev/prod isolation, auto-suspend on free tier, and native HTTP driver optimized for Next.js serverless functions. No connection pool management required. |
| Drizzle ORM | 0.45.x (drizzle-orm) / 0.31.x (drizzle-kit) | Schema definition and queries | TypeScript-first ORM with SQL-like query builder — you write near-SQL without magic. Supports Neon's HTTP driver natively (`drizzle-orm/neon-http`). Supports RLS policies for tenant isolation. Lightweight with no runtime overhead. |
| @neondatabase/serverless | 1.1.x | Neon connection driver | Required for Neon HTTP driver; pairs directly with `drizzle-orm/neon-http`. |
### File Storage
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| UploadThing | 7.7.x | Tab images, PDFs, file uploads | TypeScript-native file upload service built for Next.js. Handles authentication in middleware (you return user metadata; UploadThing enforces it), stores files on their CDN, and returns persistent URLs. No S3 bucket management required. Free tier supports the project's initial scale. |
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
### Server State and Forms
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| TanStack Query (React Query) | 5.100.x | Client-side data fetching and cache | For client components that need to read/mutate data (chord timer score saving, fretboard quiz results). Handles loading/error states, background refetching, and optimistic updates. Pairs with Server Actions for mutations or Route Handlers for reads. |
| Zustand | 5.0.x | Local UI state | For chord timer's in-session state (current chord pair, timer running, live count). These are UI-only states that don't need server persistence until the session ends. Simpler than Context for this scope. |
| React Hook Form | 7.75.x | Form state and validation | Uncontrolled form management with minimal re-renders. Used for lesson creation forms (multi-field, multi-step). |
| Zod | 4.4.x | Schema validation | Validate form inputs on the client and server. Pairs with React Hook Form via `@hookform/resolvers/zod`. Define a schema once, use it in both Server Actions and forms. |
### Email
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Resend | 6.12.x | Transactional email sending | Simple API, reliable deliverability, generous free tier (3,000 emails/month). Better Auth's invitation system accepts a `sendInvitationEmail` callback — wire it to Resend. |
| @react-email/components | 1.0.x | Email templates | Build invitation and welcome emails as React components. Renders to HTML/text. Pairs naturally with Resend. |
### Toolchain
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Biome | latest | Linting + formatting | Single tool replaces ESLint + Prettier. Faster, zero config for TypeScript/React projects. |
| GrowthBook | 2.2.x (@growthbook/growthbook) | Feature flags | Open source, self-hostable or free cloud. Flags are evaluated in our server, so no user data is sent to it. |
| Vitest | latest | Unit + integration tests | Native ESM support, compatible with React Testing Library, fast. Use for testing utility functions (chord diagram logic, fretboard note calculation) and Server Action logic. |

## Setup, dev server, validation

- Fresh checkout: `npm ci`. Real env values live in `.env.local` (not committed; copy it from the main checkout if present). Vars: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL`, `GROWTHBOOK_CLIENT_KEY` (optional: without it every flag is off), `GROWTHBOOK_API_HOST` (self-hosted GrowthBook only).
- Dev server on a given port: `npx next dev -p <port>`.
- Validation (same as `factory/checks.sh`): `npx biome lint .`, `npx tsc --noEmit`, `npx vitest run`, `npx next build`.

## Database migrations

Dev and production are separate Neon databases. `.env.local` points at dev;
`.env.production` (not committed) holds only the production `DATABASE_URL`.

- **Change the schema** in `src/lib/db/schema.ts`, then run
  `npx drizzle-kit generate` and commit the new file in `drizzle/` with the code.
  Never use `drizzle-kit push`: it changes a database without a migration file.
- **Apply to dev** with `npm run migrate`.
- **Production** migrates on every production deploy (`buildCommand` in
  `vercel.json`); a failing migration fails the deploy. By hand:
  `npm run migrate:prod`.

## Feature flags

Every new feature ships behind a feature flag. Bug fixes and maintenance (package
updates, refactors, docs, tooling) don't. Flags live in GrowthBook (open source)
and are read through `src/lib/flags.ts`.

- **One flag per feature (story)**, not per issue or PR. Every issue of the
  feature carries the GitHub label `flag:<key>`, and every PR uses that one key.
- **Merge small and often to `main`**, unfinished work included. With the flag off,
  the app must behave as if the code weren't there.
- **Register** the key in `flags` in `src/lib/flags.ts` with a one-line
  description. Keep entries in alphabetical order.
- **Check** it on the server with `await isEnabled("<key>", session.user)`, in pages
  and in every Server Action and route handler of the feature. Pass a boolean prop
  to client components. A flag never replaces a role or ownership check.
- **Migrations aren't flagged**: they run for everyone, so a flagged feature may
  only add tables or nullable columns. Drop or rename things after the release.
- **Try it locally** with `FLAGS_ON=<key> npx next dev`. In tests, mock
  `isEnabled` and cover both on and off.
- **Release** by turning the flag on in GrowthBook; target `role` or `id` to start
  with a few users. Turn it off to roll back.
- **Clean up** once the feature is on for everyone: a maintenance issue deletes the
  entry and the old code path. TypeScript reports every use left behind.

## Software factory

`/factory run` builds every open GitHub issue labeled `factory` through
intake → spec → build → gate → review → approve, one PR per issue. State is in
`factory/jobs/` (gitignored); `factory/bin/job` is its only writer. Checks:
`factory/checks.sh`, which CI also runs on every PR. Intake types each issue as
feature, bug or maintenance and gives features a flag. Dashboard: `cd factory && python3 -m http.server`, then
open http://localhost:8000/dashboard.html.

Each job works in its own git worktree, a full checkout of the repo at
`.worktrees/<job-id>` (gitignored). A tool run from the repo root that doesn't
read `.gitignore` sees those copies too; exclude `.worktrees/` in its config.

`.planning/` is the archived GSD history (phases 1 to 9). Read it for past decisions; don't update it. New work is tracked as GitHub issues.
