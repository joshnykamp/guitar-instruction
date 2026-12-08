<!-- GSD:project-start source:PROJECT.md -->
## Project

**Guitar Instruction Platform**

A web-based platform for guitar teachers to manage students and share structured lesson content — notes, YouTube videos, tabs, and practice goals. Students get accounts through teacher invite or self-registration, and the platform includes interactive learning tools (chord change timer, fretboard explorer/quiz) available to all logged-in users.

**Core Value:** A teacher can share a complete, structured lesson with a student in one place — video, tab, notes, and practice goals — and track whether the student engaged with it.

### Constraints

- **Platform**: Browser-only in v1
- **Video**: No video hosting — YouTube embeds only (keeps storage costs and complexity low)
- **Monetization**: None in v1 — no billing infrastructure needed
- **Theme**: Dark mode throughout (this is a hard requirement, not a preference)
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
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
| Vitest | latest | Unit + integration tests | Native ESM support, compatible with React Testing Library, fast. Use for testing utility functions (chord diagram logic, fretboard note calculation) and Server Action logic. |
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
## Installation
# Core
# Auth
# Database
# File uploads
# UI
# shadcn/ui: installed via CLI, not npm
# Canvas / interactive tools
# Server state + forms
# Email
# Dev toolchain
## Key Configuration Notes
## Sources
- Next.js 15 release blog: https://nextjs.org/blog/next-15 (October 2024, verified)
- Better Auth organization plugin: https://better-auth.com/docs/plugins/organization (verified via Context7 /better-auth/better-auth)
- Drizzle ORM RLS docs: https://orm.drizzle.team/docs/rls (verified via Context7 /drizzle-team/drizzle-orm-docs)
- Neon + Drizzle setup: https://neon.com/docs/guides/drizzle (verified via Context7 /websites/neon)
- UploadThing Next.js guide: verified via Context7 /pingdotgg/uploadthing
- react-konva event delegation: verified via Context7 /konvajs/site
- shadcn/ui dark mode: verified via Context7 /websites/ui_shadcn
- All package versions verified against npm registry (2026-05-10)
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->

## Setup, dev server, validation

- Fresh checkout: `npm ci`. Real env values live in `.env.local` (not committed; copy it from the main checkout if present). Vars: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL`.
- Dev server on a given port: `npx next dev -p <port>`.
- Validation (same as `factory/checks.sh`): `npx tsc --noEmit`, `npx vitest run`, `npx next build`. Lint (`npm run lint`) is currently broken because `biome.json` uses the Biome 1.9 schema.

## Software factory

`/factory run` builds every open GitHub issue labeled `factory` through
intake → spec → build → gate → review → approve, one PR per issue. State is in
`factory/jobs/` (gitignored); `factory/bin/job` is its only writer. Checks:
`factory/checks.sh`. Dashboard: `cd factory && python3 -m http.server`, then
open http://localhost:8000/dashboard.html.

Each job works in its own git worktree, a full checkout of the repo at
`.worktrees/<job-id>` (gitignored). A tool run from the repo root that doesn't
read `.gitignore` sees those copies too; exclude `.worktrees/` in its config.

Factory agents follow the factory pipeline, not the GSD workflow: they edit
files directly in their worktree and do not write to `.planning/`.
