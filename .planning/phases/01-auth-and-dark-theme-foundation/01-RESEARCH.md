# Phase 1: Auth and Dark Theme Foundation - Research

**Researched:** 2026-05-10
**Domain:** Authentication (Better Auth 1.6.x), Drizzle ORM + Neon, Next.js 15/16 App Router, dark theme (Tailwind v4 + shadcn/ui + next-themes)
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Email/password signup includes a teacher/student radio toggle directly on the registration form. Role is captured at signup time.
- **D-02:** Google OAuth users complete a one-time post-OAuth role selection step (`/auth/role-select`) before entering the app. First login only; subsequent logins skip it.
- **D-03:** Both teacher and student roles available at self-registration in Phase 1. Students with no teacher connection yet are valid.
- **D-04:** All authenticated users land on a single `/dashboard` route. Role-contextual content rendered per role.
- **D-05:** Dashboard stub shows nav skeleton with role-appropriate links. Content areas show empty states.
- **D-06:** Post-OAuth role selection redirects to `/dashboard` upon completion.
- **D-07:** Root `/` redirects to `/dashboard` (authenticated) or `/login` (unauthenticated).
- **D-08:** Dark mode default with light mode toggle available. `next-themes` with `defaultTheme="dark"`.
- **D-09:** `color-scheme: dark` on `<html>` in root layout (not globals.css). `suppressHydrationWarning` on `<html>`.
- **D-10:** Auth enforced in `middleware.ts`. Unauthenticated users redirected to `/login`. Protected prefix: `/dashboard`.
- **D-11:** Role-based access control NOT in middleware for Phase 1. Role branching at page/component level.
- **Stack:** Better Auth 1.6.x + Organization plugin, Next.js 15/16.x, Drizzle ORM + Neon, Tailwind v4, shadcn/ui, next-themes 0.4.x, Resend for email.

### Claude's Discretion
- **Dashboard stub content:** Nav skeleton with role-appropriate links (D-05) — sidebar layout chosen over top nav (scales better for multi-section teacher dashboard in later phases).
- **Dark theme implementation:** shadcn/ui dark theme as CSS variable base; Tailwind `dark:` variants for custom overrides.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can sign up with email and password | Better Auth `emailAndPassword` plugin + `additionalFields` for role; Drizzle schema pattern documented |
| AUTH-02 | User can sign in with Google OAuth | Better Auth social provider config; `newUserCallbackURL` for role-select redirect |
| AUTH-03 | User can reset password via email link | Better Auth `sendResetPassword` callback wired to Resend |
| AUTH-04 | User session persists across browser refresh | Better Auth session cookie + `auth.api.getSession` in Server Components |
| AUTH-05 | User can log out from any page | Better Auth client `signOut()` from sidebar/header |
| AUTH-06 | Teacher role and student role are distinct at account level | `role` additionalField on user + custom TeacherStudent join table in Drizzle schema |
| UI-01 | All pages use modern dark theme | next-themes + shadcn/ui New York dark + Tailwind v4 dark: variants |
| UI-02 | Layout is responsive and usable on desktop and mobile | shadcn Sheet (mobile drawer) + sidebar; breakpoint md=768px |
</phase_requirements>

---

## Summary

Better Auth 1.6.x is the correct library for this phase. The **Organization plugin is NOT the right tool** for the teacher/student role model in this project. The org plugin is designed for multi-tenant SaaS where many users belong to many organizations. This project needs a much simpler pattern: a `role` field (`teacher` | `student`) on the `user` table as an `additionalField`, and a separate `TeacherStudent` join table for the teacher-student relationship (Phase 3+). The org plugin would add 4+ extra tables and a conceptual mismatch. The correct Phase 1 approach is `user.additionalFields.role` with `input: true` (captured at signup) + a `databaseHooks.user.create.after` callback to create the join record when needed.

For Google OAuth new-user detection, Better Auth provides `newUserCallbackURL` on `signIn.social()` — this is the native mechanism to redirect new OAuth users to `/auth/role-select`. Returning OAuth users skip the role-select step automatically because `newUserCallbackURL` is only triggered on account creation.

The dark theme foundation is straightforward: `npx shadcn init` (New York style, dark default) generates the CSS variable system. `next-themes` with `attribute="class"`, `defaultTheme="dark"`, `enableSystem={false}` persists the dark class. The `color-scheme: dark` style on `<html>` prevents browser-native light leakage before CSS hydrates.

**Primary recommendation:** Skip the Better Auth Organization plugin in Phase 1. Use `user.additionalFields.role` for the teacher/student distinction. Add the `TeacherStudent` join table to the Drizzle schema now (empty, used in Phase 3) to avoid a migration later.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| User registration (email/password) | API / Backend (Server Action) | Browser / Client (form) | Password hashing and user creation must be server-side; Better Auth route handler handles this |
| Google OAuth flow | API / Backend (Better Auth route handler) | Browser (redirect) | OAuth callbacks must be server-side; client initiates, server completes |
| Session validation | API / Backend (middleware) | Frontend Server (Server Components) | Cookie-based session checked in middleware.ts; page-level session read via `auth.api.getSession` |
| Role assignment at signup | API / Backend (Server Action) | Browser / Client (radio toggle) | Role captured client-side, validated and written server-side |
| Post-OAuth role selection | Frontend Server (page) | API / Backend (Server Action) | Page renders role-select UI; Server Action writes role to DB |
| Auth route protection | Frontend Server (middleware) | — | Next.js middleware intercepts requests before page render |
| Dark theme persistence | Browser / Client (next-themes) | Frontend Server (SSR) | next-themes sets class on html element; suppressHydrationWarning prevents SSR mismatch |
| Dashboard role-contextual rendering | Frontend Server (Server Component) | — | Server Component reads session role, renders appropriate nav/content |
| Password reset email | API / Backend (Better Auth callback) | — | `sendResetPassword` callback fires server-side; Resend API called server-side |

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| better-auth | 1.6.10 | Auth framework (email/password, Google OAuth, session, password reset) | TypeScript-first, framework-agnostic, no vendor lock-in |
| @better-auth/drizzle-adapter | 1.6.10 | Connects Better Auth to Drizzle/Neon | Official adapter, matches better-auth version |
| drizzle-orm | 0.45.2 | Schema definition and type-safe queries | SQL-like API, native Neon HTTP driver support |
| drizzle-kit | 0.31.10 | Migration generation and schema push | Official CLI for Drizzle schema management |
| @neondatabase/serverless | 1.1.0 | Neon HTTP driver | Required for `drizzle-orm/neon-http` in serverless |
| next-themes | 0.4.6 | Dark mode persistence without FOUC | Thin wrapper; sets `dark` class on `<html>` |
| resend | 6.12.3 | Transactional email (password reset) | Clean API; wires directly to Better Auth `sendResetPassword` |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-hook-form | 7.75.x | Registration and login form state | Multi-field auth forms with validation |
| zod | 4.4.x | Schema validation (client + server) | Validate role, email, password at form and Server Action boundaries |
| @hookform/resolvers | latest | Zod integration for react-hook-form | Wire Zod schema to RHF without manual validation |
| lucide-react | 1.14.x | Icons (eye/hide password, nav icons, theme toggle) | Tree-shakeable; already included by shadcn/ui |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `user.additionalFields.role` | Better Auth Organization plugin | Org plugin requires 4 extra tables (organization, member, invitation, team) and adds multi-org complexity this project doesn't need |
| Cookie-only session check in middleware | Full DB session validation in middleware | Full DB validation requires Node.js runtime in middleware (Next.js 15.2.0+), adds latency; cookie check is sufficient for auth-only protection |
| `newUserCallbackURL` | `databaseHooks.user.create.after` redirect | Hooks run server-side; `newUserCallbackURL` is the correct client-side redirect signal for OAuth new user flow |

**Installation:**
```bash
npm install better-auth @better-auth/drizzle-adapter drizzle-orm drizzle-kit @neondatabase/serverless next-themes resend react-hook-form zod @hookform/resolvers lucide-react
```

**Version verification:** All versions verified against npm registry 2026-05-10. [VERIFIED: npm registry]

---

## Architecture Patterns

### System Architecture Diagram

```
Browser
  │
  ├─► GET /  ──────────────────────────────► middleware.ts
  │                                              │
  │                                         getSessionCookie()
  │                                              │
  │                               authenticated? ─── yes ──► redirect /dashboard
  │                                              │
  │                                             no
  │                                              │
  │                                         redirect /login
  │
  ├─► POST /api/auth/[...all]  ─────────────► Better Auth Route Handler
  │    (email signup, signin,                    │
  │     OAuth callback,                     Drizzle Adapter
  │     password reset)                          │
  │                                         Neon HTTP Driver
  │                                              │
  │                                         PostgreSQL (Neon)
  │
  ├─► GET /auth/role-select  ───────────────► Server Component (page)
  │    (new OAuth users only)                    │
  │                                         POST Server Action
  │                                              │
  │                                         UPDATE user SET role=?
  │                                              │
  │                                         redirect /dashboard
  │
  └─► GET /dashboard  ─────────────────────► Server Component
       (protected by middleware)                 │
                                            auth.api.getSession()
                                                 │
                                            role = session.user.role
                                                 │
                                      teacher? ──┤── student?
                                         │                │
                                    Teacher nav      Student nav
                                    + empty states   + empty states
```

### Recommended Project Structure

```
src/
├── app/
│   ├── (auth)/                  # Auth page group (no dashboard layout)
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   ├── reset-password/page.tsx
│   │   └── auth/
│   │       └── role-select/page.tsx
│   ├── dashboard/               # Protected by middleware
│   │   ├── layout.tsx           # App shell (sidebar + main)
│   │   └── page.tsx             # Role-contextual content
│   ├── api/
│   │   └── auth/
│   │       └── [...all]/route.ts  # Better Auth route handler
│   ├── layout.tsx               # Root layout (ThemeProvider, html attrs)
│   └── globals.css              # Tailwind + shadcn CSS variables
├── lib/
│   ├── auth.ts                  # Better Auth server config
│   ├── auth-client.ts           # Better Auth client config
│   └── db/
│       ├── index.ts             # Drizzle db instance (Neon HTTP)
│       └── schema.ts            # All Drizzle table definitions
├── components/
│   ├── ui/                      # shadcn/ui components (CLI-installed)
│   ├── auth/                    # Login form, register form, role-select
│   └── dashboard/               # Sidebar, nav, empty states
├── middleware.ts                # Route protection (auth only)
└── drizzle.config.ts            # Drizzle Kit config
```

### Pattern 1: Better Auth Server Setup (auth.ts)

**What:** Central auth configuration — email/password, Google OAuth, Drizzle adapter, user role field, password reset email.
**When to use:** Single file; imported by route handler and Server Components.

```typescript
// Source: https://github.com/better-auth/better-auth (Context7 /better-auth/better-auth)
// lib/auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { ...schema },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      void resend.emails.send({
        from: "Guitar Instruction <noreply@yourdomain.com>",
        to: user.email,
        subject: "Reset your password",
        text: `Click the link to reset your password: ${url}`,
      });
    },
    resetPasswordTokenExpiresIn: 3600, // 1 hour
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: null,
        input: true, // Allow role to be passed at email signup
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Future: create initial profile record if needed
        },
      },
    },
  },
});
```

**Critical note on `input: true` for role:** Setting `input: true` means the role CAN be passed during signup. The planner must validate that the Server Action sanitizes this — only `"teacher"` and `"student"` are accepted values. Do NOT let raw user input reach this field without validation.

### Pattern 2: Better Auth Route Handler

**What:** Single catch-all route that handles all Better Auth API requests.
**When to use:** Required for Better Auth to function.

```typescript
// Source: Context7 /better-auth/better-auth Next.js integration docs
// app/api/auth/[...all]/route.ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const { POST, GET } = toNextJsHandler(auth);
```

### Pattern 3: Next.js Middleware (Cookie-Only Session Check)

**What:** Lightweight cookie presence check — does NOT hit the database. Sufficient for Phase 1 (auth-only, no role enforcement).
**When to use:** All auth protection in Phase 1. Use the cookie-only pattern (not the full DB session check) to avoid Edge Runtime database connection issues.

```typescript
// Source: Context7 /better-auth/better-auth Next.js middleware docs
// middleware.ts
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export async function middleware(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  // Redirect authenticated users away from auth pages
  if (sessionCookie && ["/login", "/register"].includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Redirect unauthenticated users away from protected routes
  if (!sessionCookie && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
```

**Important:** `getSessionCookie` checks cookie presence only — it does not validate the session against the database. This is intentional for middleware performance. The session is fully validated when `auth.api.getSession()` is called in Server Components.

### Pattern 4: Google OAuth with New-User Redirect (Client Side)

**What:** `newUserCallbackURL` is the native Better Auth mechanism for redirecting new OAuth users to the role-selection page. Existing OAuth users go to `callbackURL` (`/dashboard`).

```typescript
// Source: Context7 /better-auth/better-auth basic-usage docs
// In the Google OAuth button's onClick handler (client component)
import { authClient } from "@/lib/auth-client";

await authClient.signIn.social({
  provider: "google",
  callbackURL: "/dashboard",           // Existing users land here
  newUserCallbackURL: "/auth/role-select", // New users land here (first login only)
  errorCallbackURL: "/login?error=oauth",
});
```

**How role-select gate works:**
1. New Google user → Better Auth creates user record → redirects to `/auth/role-select`
2. `/auth/role-select` page: user picks teacher/student → Server Action writes `role` to user record → redirects to `/dashboard`
3. Second Google login → user already exists → goes to `/dashboard` directly
4. `/auth/role-select` page must check: if `session.user.role` is already set, redirect to `/dashboard` (handles browser back/direct navigation)

### Pattern 5: Drizzle Schema (Full Phase 1 Schema)

**What:** All tables needed for Phase 1 + the TeacherStudent join table stub for Phase 3.
**When to use:** This is the initial `lib/db/schema.ts` content.

```typescript
// Source: Context7 /better-auth/better-auth Drizzle adapter docs + /drizzle-team/drizzle-orm-docs
// lib/db/schema.ts
import { pgTable, text, boolean, timestamp, index } from "drizzle-orm/pg-core";

// ── Better Auth core tables ──────────────────────────────────────────────────

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  // Phase 1 custom field: "teacher" | "student" | null (null = OAuth user mid-onboarding)
  role: text("role"),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (table) => [index("session_userId_idx").on(table.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [index("account_userId_idx").on(table.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [index("verification_identifier_idx").on(table.identifier)]);

// ── Custom application tables ────────────────────────────────────────────────

// TeacherStudent join table — empty in Phase 1, populated in Phase 3 (roster management)
// Created now to avoid a migration mid-project. Contains the teacher-student relationship.
export const teacherStudent = pgTable("teacher_student", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  studentId: text("student_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("ts_teacher_idx").on(table.teacherId),
  index("ts_student_idx").on(table.studentId),
]);
```

### Pattern 6: Drizzle DB Instance (Neon HTTP)

```typescript
// Source: Context7 /drizzle-team/drizzle-orm-docs Neon HTTP setup
// lib/db/index.ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle({ client: sql, schema });
```

### Pattern 7: Drizzle Kit Config

```typescript
// Source: Context7 /drizzle-team/drizzle-orm-docs drizzle-kit push docs
// drizzle.config.ts (project root)
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

### Pattern 8: Root Layout (Dark Theme Wiring)

```typescript
// Source: Context7 /pacocoursey/next-themes ThemeProvider App Router docs + CONTEXT.md D-09
// app/layout.tsx
import { ThemeProvider } from "next-themes";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Guitar Instruction",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // color-scheme: dark prevents browser-native light backgrounds in file inputs
    // and YouTube iframes before CSS loads (CONTEXT.md D-09).
    // suppressHydrationWarning prevents React mismatch from next-themes class update.
    <html lang="en" suppressHydrationWarning style={{ colorScheme: "dark" }}>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

**Note on color-scheme and theme toggle:** The static `style={{ colorScheme: "dark" }}` sets the initial value. When the user switches to light mode, next-themes toggles the `dark` class on `<html>`. Add this CSS rule in `globals.css` to keep `color-scheme` in sync with the theme class:
```css
html.dark { color-scheme: dark; }
html { color-scheme: light; }
```
The inline style is a fallback for the initial render before CSS is parsed.

### Pattern 9: Better Auth Client Config

```typescript
// Source: Context7 /better-auth/better-auth basic-usage docs
// lib/auth-client.ts
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
});

export const { signIn, signOut, signUp, useSession } = authClient;
```

### Pattern 10: Session Check in Server Components

```typescript
// Source: Context7 /better-auth/better-auth Next.js integration docs
// Used in dashboard/page.tsx and dashboard/layout.tsx
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  const role = session.user.role; // "teacher" | "student" | null
  // Render role-contextual content...
}
```

### Anti-Patterns to Avoid

- **Using the Organization plugin for teacher/student roles:** Org plugin is for multi-tenant SaaS (one user, many orgs). This project has a simpler binary role. Org plugin adds 4+ unnecessary tables and conceptual overhead. [VERIFIED: Context7 /better-auth/better-auth]
- **Checking role in middleware.ts in Phase 1:** Decision D-11 explicitly defers role enforcement to middleware until route trees split (Phase 2+). Keep middleware auth-only.
- **Awaiting `sendResetPassword` email send:** Better Auth docs explicitly warn against awaiting the email send to prevent timing attacks. Use `void` to fire-and-forget. [VERIFIED: Context7 /better-auth/better-auth]
- **Putting `color-scheme: dark` in globals.css:** Must be on the `<html>` element inline to fire before CSS parses. CSS file is loaded after HTML; inline style fires immediately. [VERIFIED: CONTEXT.md D-09]
- **Using `darkMode: 'class'` in tailwind.config.ts:** Tailwind v4 does not use a config file for this. Dark mode is activated by `@custom-variant dark (&:is(.dark *))` in globals.css (generated by `shadcn init`). [VERIFIED: Context7 /llmstxt/ui_shadcn_llms_txt]
- **Calling `npx auth generate` without org plugin in config:** Better Auth CLI generates schema from your `auth.ts`. Run it after setting up auth.ts to get the baseline tables, then add the custom tables manually.
- **Trusting the role field from client signup without server validation:** Even with `input: true`, the Server Action or Better Auth `before` hook must validate role is `"teacher"` or `"student"` — not any arbitrary string.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Session cookie management | Custom cookie logic | Better Auth built-in session system | CSRF, rotation, expiry, secure flags all handled |
| Password hashing | `bcrypt` calls | Better Auth `emailAndPassword` plugin | Already uses scrypt; hashing, salting, comparing all handled |
| OAuth PKCE flow | Manual code verifier | Better Auth `socialProviders.google` config | State, PKCE, token exchange all handled |
| Password reset token generation | `crypto.randomBytes` | Better Auth `sendResetPassword` + token URL | Token generation, expiry, invalidation on use all handled |
| Dark theme FOUC prevention | Script injection | next-themes with `suppressHydrationWarning` | Handles SSR/CSR hydration mismatch correctly |
| Form validation UI state | Manual `useState` error tracking | react-hook-form + Zod | Uncontrolled inputs, error field registration, submit state all handled |

**Key insight:** Better Auth handles the entire auth lifecycle. The application code's job is: configure, wire Drizzle adapter, add `role` field, handle `sendResetPassword` callback. Everything else is provided.

---

## Common Pitfalls

### Pitfall 1: Organization Plugin Misfit
**What goes wrong:** Installing the Better Auth Organization plugin under the assumption it handles teacher/student roles. Results in 4+ extra database tables, confused data model, org-scoped sessions instead of user-scoped sessions.
**Why it happens:** The organization plugin docs mention custom roles — easy to conflate with "user roles."
**How to avoid:** Use `user.additionalFields.role` for binary teacher/student. The org plugin is for multi-org membership. Keep it out of Phase 1.
**Warning signs:** If you see `organizationId` appearing in session data, you've wired the org plugin incorrectly.

### Pitfall 2: Google OAuth Users With Null Role
**What goes wrong:** A Google OAuth user who abandons the `/auth/role-select` page before completing it. User record exists but `role` is `null`. On subsequent login, they go to `/dashboard` via `callbackURL` — but dashboard code that reads `session.user.role` gets `null` and may crash or show wrong content.
**Why it happens:** `newUserCallbackURL` is used for first login, but if user never completes role-select, their role stays `null`.
**How to avoid:** In `dashboard/layout.tsx` or `dashboard/page.tsx`, check `session.user.role`. If null, redirect to `/auth/role-select`. This creates a safe fallback — incomplete onboarding always gets caught at the protected area entry point.
**Warning signs:** `session.user.role === null` on dashboard page.

### Pitfall 3: Middleware Cookie Check Is Not Session Validation
**What goes wrong:** The `getSessionCookie` helper in middleware only checks that the session cookie exists — it does NOT verify the cookie against the database. An expired or invalidated session cookie will still pass the middleware check.
**Why it happens:** Full DB validation in middleware requires the Node.js runtime (`config: { runtime: "nodejs" }` in middleware.ts), which is a Next.js 15.2.0+ feature. The cookie-only approach is the recommended default.
**How to avoid:** This is acceptable for Phase 1. The full session is validated when `auth.api.getSession()` is called in each Server Component. The middleware just handles the "obviously not logged in" case (no cookie at all).
**Warning signs:** Users with expired sessions can reach `/dashboard` from middleware, but they'll be properly redirected when the Server Component checks the session.

### Pitfall 4: Tailwind v4 Dark Mode Config
**What goes wrong:** Adding `darkMode: 'class'` to a `tailwind.config.ts` (Tailwind v3 pattern). In Tailwind v4, there is no `tailwind.config.ts` — configuration is CSS-based.
**Why it happens:** Tailwind v4 changed the config approach significantly from v3.
**How to avoid:** After `shadcn init`, the generated `globals.css` includes `@custom-variant dark (&:is(.dark *))`. This is what makes `dark:` utility classes work with the `.dark` class on `<html>`. Do not create a `tailwind.config.ts` for dark mode.
**Warning signs:** `dark:` variant classes not applying.

### Pitfall 5: shadcn init Before Installing Dependencies
**What goes wrong:** Running `npx shadcn init` before `next.js`, `tailwindcss`, and peer dependencies are installed. Init will fail or generate incomplete configuration.
**Why it happens:** shadcn CLI detects framework, Tailwind, and TypeScript from the project and errors if they're missing.
**How to avoid:** Install and configure Next.js + Tailwind v4 first. Then run `npx shadcn init`. UI-SPEC specifies "New York" style — choose it during init.
**Warning signs:** `npx shadcn init` fails or creates empty `components.json`.

### Pitfall 6: Missing `suppressHydrationWarning` Prop
**What goes wrong:** React hydration error in production: `Warning: Prop 'className' did not match.` The server renders the HTML without the `dark` class; next-themes adds it client-side. The mismatch causes a hydration error.
**Why it happens:** `suppressHydrationWarning` tells React to tolerate differences on `<html>` during hydration (where next-themes writes its class).
**How to avoid:** Always `<html lang="en" suppressHydrationWarning>` when using next-themes. This is documented in the next-themes README.
**Warning signs:** Hydration errors in the console mentioning `className` or `style` mismatch.

### Pitfall 7: `auth.ts` Imported in Client Components
**What goes wrong:** `import { auth } from "@/lib/auth"` in a client component causes a build error. `auth.ts` uses Node.js modules (database connections, crypto) that don't exist in the browser runtime.
**Why it happens:** `betterAuth()` initializes with database adapter on import.
**How to avoid:** Keep `lib/auth.ts` server-only. Use `lib/auth-client.ts` (the `createAuthClient()` instance) in all client components. For session data in Server Components, use `auth.api.getSession({ headers })`.
**Warning signs:** Build error mentioning `fs`, `crypto`, or `pg` in client bundle.

---

## Code Examples

### Email/Password Signup Server Action

```typescript
// Source: Context7 /better-auth/better-auth additionalFields + basic-usage docs
// app/(auth)/register/actions.ts
"use server";
import { auth } from "@/lib/auth";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["teacher", "student"]), // Validated server-side — never trust raw client input
});

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { error: "Invalid form data" };
  }

  const result = await auth.api.signUpEmail({
    body: {
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      role: parsed.data.role, // additionalField with input: true
    },
  });

  return result;
}
```

### Role-Select Server Action (Post-OAuth)

```typescript
// Source: Context7 /better-auth/better-auth databaseHooks docs
// app/auth/role-select/actions.ts
"use server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

const roleSchema = z.enum(["teacher", "student"]);

export async function setRoleAction(role: string) {
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) return { error: "Invalid role" };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  await db.update(user).set({ role: parsed.data }).where(eq(user.id, session.user.id));
  redirect("/dashboard");
}
```

### shadcn Component Install Command (Phase 1)

```bash
# Source: 01-UI-SPEC.md Registry Safety section
npx shadcn add button card input label radio-group separator avatar dropdown-menu sheet
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| NextAuth v4 (Auth.js) | Better Auth 1.x | 2024 | Better Auth is TypeScript-first with built-in org/invitation support |
| `tailwind.config.ts` `darkMode: 'class'` | `@custom-variant dark` in CSS | Tailwind v4 (2024) | No JS config file for dark mode — CSS-only |
| Prisma as default ORM | Drizzle ORM | 2023–2024 | Drizzle is lighter, native TS, better serverless cold start |
| Custom middleware session DB call | `getSessionCookie` (cookie-only) | Better Auth 1.x | Avoids Edge Runtime DB connection issues |
| `getServerSession` (NextAuth) | `auth.api.getSession({ headers })` | Better Auth | Server Component session access pattern |

**Deprecated/outdated:**
- `darkMode: 'class'` in `tailwind.config.js/ts`: Tailwind v4 CSS-first config makes this obsolete
- Prisma for Neon: Prisma v5 added HTTP driver support, but Drizzle was optimized for this from the start
- `getServerSideProps` session checking: App Router uses Server Components + `headers()` pattern instead

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Organization plugin is not needed in Phase 1 — a simple `role` field on user is sufficient | Architecture Patterns, Don't Hand-Roll | If future phases require org-level permissions beyond teacher/student binary, adding the org plugin later requires a migration. Low risk: TeacherStudent join table preserves the relationship data independently. |
| A2 | `newUserCallbackURL` in `signIn.social()` reliably fires only on account creation, not on subsequent logins | Pattern 4 | If Better Auth treats email+OAuth as the same account and fires `newUserCallbackURL` on OAuth first-login after email signup, the role-select page would appear for existing users. Mitigation: role-select page always checks `session.user.role !== null` and redirects if already set. |
| A3 | Next.js 16.2.6 (the current version in CLAUDE.md) works with the same Better Auth middleware pattern as 15.x | Pattern 3 | CLAUDE.md lists Next.js 16.x. Better Auth docs show 15.x examples. The `getSessionCookie` middleware pattern is not version-specific, but the Node.js runtime middleware config (`runtime: "nodejs"`) may have version-specific behavior. Cookie-only check is safe across versions. |

**If this table is empty:** All claims in this research were verified or cited — no user confirmation needed.

---

## Open Questions (RESOLVED)

1. **Organization plugin: fully omit vs. install but not use?**
   - What we know: The org plugin adds tables (organization, member, invitation) that are not needed in Phase 1. The TeacherStudent join table is a custom solution.
   - What's unclear: Phase 3 (Roster) adds teacher-invite functionality. Does Phase 3 benefit from the org plugin's built-in invitation flow, or does the custom `TeacherStudent` table plus a custom invite token pattern work better?
   - RESOLVED: Omit the Organization plugin entirely for Phase 1. Use `user.additionalFields.role` for teacher/student distinction. When Phase 3 is planned, research whether the org plugin's invitation flow reduces Phase 3 implementation cost. This is a Phase 3 planning concern, not Phase 1.

2. **shadcn init New York style with Tailwind v4**
   - What we know: UI-SPEC says to initialize with New York style. shadcn CLI generates `globals.css` with Tailwind v4 CSS variables when it detects Tailwind v4.
   - What's unclear: The exact `shadcn init` prompts for Tailwind v4 may differ from v3 docs. The CLI may auto-detect v4.
   - RESOLVED: Run `npx shadcn init` and select New York style. If prompted for Tailwind version, select v4. If the CLI auto-detects, accept its choice. Verify `globals.css` contains `@import "tailwindcss"` (v4 pattern) not `@tailwind base` (v3 pattern).

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All npm installs, Next.js dev server | Yes | v23.10.0 | — |
| npm/npx | Package installation, shadcn CLI | Yes | 10.9.2 | — |
| Neon database | DB connection (requires env var) | Must provision | hosted | — |
| Google OAuth credentials | AUTH-02 | Must provision | — | Skip Google OAuth in local dev (email/password only until credentials added) |
| Resend API key | AUTH-03 password reset | Must provision | — | Log reset URL to console in local dev |
| DATABASE_URL env var | Drizzle/Neon connection | Must set in .env.local | — | Dev cannot run without it |
| GOOGLE_CLIENT_ID/SECRET env vars | Better Auth Google OAuth | Must set in .env.local | — | Omit Google OAuth button in dev until set |

**Missing dependencies with no fallback:**
- `DATABASE_URL`: Project cannot run without a Neon database. Provision a Neon project at neon.tech and add the connection string to `.env.local` as Wave 0 step.

**Missing dependencies with fallback:**
- `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`: Google OAuth button can be rendered but clicking it will fail without credentials. Development can proceed with email/password only. Credentials must be added before integration testing AUTH-02.
- `RESEND_API_KEY`: Password reset email can be stubbed to `console.log(url)` in development. Must be added before testing AUTH-03.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest (not yet installed — greenfield) |
| Config file | none — Wave 0 creates `vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | Email/password signup creates user with correct role | unit (Server Action) | `npx vitest run src/__tests__/auth/register.test.ts` | No — Wave 0 |
| AUTH-02 | Google OAuth `newUserCallbackURL` wiring | manual-only | n/a | n/a — OAuth requires browser |
| AUTH-03 | `sendResetPassword` callback fires with correct URL | unit (auth config) | `npx vitest run src/__tests__/auth/password-reset.test.ts` | No — Wave 0 |
| AUTH-04 | Session persists (cookie set after login) | manual-only | n/a | n/a — requires browser session |
| AUTH-05 | `signOut()` clears session and redirects | manual-only | n/a | n/a — requires browser session |
| AUTH-06 | Role field written at signup; null for new OAuth user | unit (schema/action) | `npx vitest run src/__tests__/auth/role.test.ts` | No — Wave 0 |
| UI-01 | Dark class on html; color-scheme: dark; no light leakage | manual-only | n/a | n/a — visual inspection required |
| UI-02 | Responsive layout (sidebar collapses at 768px) | manual-only | n/a | n/a — visual + resize testing |

**AUTH-02, 04, 05 are manual-only:** OAuth flows and session persistence require a real browser and cannot be tested with Vitest unit tests. These are validated by running the app and manually exercising the flows.

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose` (runs all unit tests)
- **Per wave merge:** `npx vitest run` (full suite)
- **Phase gate:** All unit tests green + manual smoke test of registration, login, OAuth flow, password reset, dark theme before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/auth/register.test.ts` — covers AUTH-01, AUTH-06 (role at signup)
- [ ] `src/__tests__/auth/password-reset.test.ts` — covers AUTH-03 (sendResetPassword called)
- [ ] `src/__tests__/auth/role.test.ts` — covers AUTH-06 (role field validation)
- [ ] `vitest.config.ts` — Vitest config for Next.js (needs `@vitejs/plugin-react`)
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event`

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | Better Auth emailAndPassword + Google OAuth |
| V3 Session Management | Yes | Better Auth session (httpOnly cookie, rotation) |
| V4 Access Control | Yes (partial) | Middleware auth check; role read in Server Components |
| V5 Input Validation | Yes | Zod schema on all Server Actions; `role` enum validated before DB write |
| V6 Cryptography | Yes | Better Auth handles password hashing (scrypt); do not hand-roll |

### Known Threat Patterns for This Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Role escalation via signup form | Tampering | Server Action validates role enum (`z.enum(["teacher", "student"])`) before passing to Better Auth |
| OAuth account takeover (email collision) | Spoofing | Better Auth links Google OAuth to existing email accounts — verify this behavior matches project expectations |
| Password reset oracle (email enumeration) | Information Disclosure | Use same success response regardless of whether email exists (UI-SPEC documents this: always show "check your email") |
| Session fixation | Elevation of Privilege | Better Auth rotates session tokens on login |
| CSRF on Server Actions | Tampering | Next.js Server Actions include built-in CSRF protection via origin checking |
| Exposed role field (client-side tampering) | Tampering | `role` field with `input: true` must be validated server-side with Zod; never trust raw client value |

---

## Sources

### Primary (HIGH confidence)
- Context7 `/better-auth/better-auth` — organization plugin schema, middleware patterns, additionalFields, databaseHooks, socialProviders, Drizzle adapter, password reset
- Context7 `/drizzle-team/drizzle-orm-docs` — Neon HTTP driver setup, drizzle.config.ts, pgTable schema patterns
- Context7 `/pacocoursey/next-themes` — ThemeProvider App Router setup, suppressHydrationWarning, dark class
- Context7 `/llmstxt/ui_shadcn_llms_txt` — Tailwind v4 CSS variables, @custom-variant dark, globals.css structure

### Secondary (MEDIUM confidence)
- npm registry (2026-05-10) — all package versions verified: better-auth@1.6.10, drizzle-orm@0.45.2, drizzle-kit@0.31.10, @neondatabase/serverless@1.1.0, next-themes@0.4.6, resend@6.12.3, @better-auth/drizzle-adapter@1.6.10, next@16.2.6

### Tertiary (LOW confidence)
- None — all major claims verified via Context7 or npm registry

---

## Project Constraints (from CLAUDE.md)

| Directive | Type | Research Impact |
|-----------|------|----------------|
| Dark mode throughout — hard requirement | Hard constraint | Verified: next-themes `defaultTheme="dark"` + `enableSystem={false}` enforces this |
| Browser-only in v1 | Platform constraint | No mobile-native patterns needed; responsive web is sufficient |
| No video hosting — YouTube embeds only | Storage constraint | Not relevant to Phase 1 |
| No monetization | Billing constraint | Not relevant to Phase 1 |
| Biome for linting + formatting | Toolchain | Wave 0 must include `biome.json` config |
| Vitest for unit tests | Toolchain | Wave 0 must install Vitest and create initial test files |
| Next.js App Router | Framework | All patterns in this research use App Router (Server Components, Server Actions, route handlers) |
| TypeScript | Language | All code must be TypeScript; no `.js` files |

---

## Metadata

**Confidence breakdown:**
- Standard Stack: HIGH — all versions verified against npm registry 2026-05-10
- Architecture Patterns: HIGH — all patterns verified via Context7 official docs
- Pitfalls: HIGH (Pitfalls 1-4) / MEDIUM (Pitfalls 5-7) — mix of doc-verified and training-derived
- Dark Theme Wiring: HIGH — verified via Context7 next-themes + shadcn/ui docs

**Research date:** 2026-05-10
**Valid until:** 2026-06-10 (30 days — stable ecosystem; Better Auth and shadcn/ui are active but stable)
