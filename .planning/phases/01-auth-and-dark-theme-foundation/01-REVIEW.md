---
phase: 01-auth-and-dark-theme-foundation
reviewed: 2026-05-10T00:00:00Z
depth: standard
files_reviewed: 31
files_reviewed_list:
  - src/__tests__/auth/password-reset.test.ts
  - src/__tests__/auth/register.test.ts
  - src/__tests__/auth/role.test.ts
  - src/app/(auth)/auth/role-select/actions.ts
  - src/app/(auth)/auth/role-select/page.tsx
  - src/app/(auth)/forgot-password/page.tsx
  - src/app/(auth)/login/page.tsx
  - src/app/(auth)/register/actions.ts
  - src/app/(auth)/register/page.tsx
  - src/app/(auth)/reset-password/page.tsx
  - src/app/api/auth/[...all]/route.ts
  - src/app/dashboard/layout.tsx
  - src/app/dashboard/page.tsx
  - src/app/globals.css
  - src/app/layout.tsx
  - src/app/page.tsx
  - src/components/auth/forgot-password-form.tsx
  - src/components/auth/google-oauth-button.tsx
  - src/components/auth/login-form.tsx
  - src/components/auth/register-form.tsx
  - src/components/auth/reset-password-form.tsx
  - src/components/auth/role-select-form.tsx
  - src/components/dashboard/empty-state.tsx
  - src/components/dashboard/mobile-nav.tsx
  - src/components/dashboard/sidebar.tsx
  - src/components/dashboard/theme-toggle.tsx
  - src/lib/auth-client.ts
  - src/lib/auth.ts
  - src/lib/db/index.ts
  - src/lib/db/schema.ts
  - src/lib/utils.ts
  - src/middleware.ts
findings:
  critical: 5
  warning: 5
  info: 4
  total: 14
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-05-10T00:00:00Z
**Depth:** standard
**Files Reviewed:** 31
**Status:** issues_found

## Summary

This phase implements email/password registration, Google OAuth, password reset, role selection, dashboard scaffolding, and dark mode theming. The overall structure is reasonable, but five critical issues were found: the middleware role-gate is missing (allowing authenticated users with no role to access the dashboard directly via URL), the `role` field is fully client-controlled with no server-side constraint, the `from` email address is hardcoded as a placeholder, the reset-password form submits with an empty token silently, and the database URL is used without a guard that would crash at build time. Five warnings cover logic gaps, missing `await`, and a navigation anti-pattern that breaks the soft-navigation model. Four info items flag dead code and test quality concerns.

---

## Critical Issues

### CR-01: Middleware does not guard the role-gate — authenticated users with no role bypass `/auth/role-select`

**File:** `src/middleware.ts:8-18`

**Issue:** The middleware only redirects unauthenticated users away from `/dashboard`. It has no knowledge of the user's `role` field. An OAuth user who completes Google sign-in and then navigates directly to `/dashboard` (skipping `/auth/role-select`) will reach `DashboardLayout`, which does perform the role check and redirects — but that redirect happens server-side after the page begins rendering, not at the edge. More critically, any future route under `/dashboard` that does NOT re-check the session (e.g., an API route handler, a streamed Server Component, or a route added by a future developer who doesn't know the convention) will be accessible with `role === null`. The role gate is a single-point-of-failure server component check, not enforced at the middleware boundary where it belongs.

The middleware also does not protect `/auth/role-select` — an unauthenticated user can reach that page and will see a server-side redirect, but the middleware config does not list it, so it is not edge-protected.

**Fix:** Add role-aware logic to middleware. Because `getSessionCookie` only reads the cookie (no DB call), the role cannot be checked here without a DB lookup. The correct pattern is to add `/auth/role-select` to the matcher and redirect to `/login` if no session cookie exists, and to rely on the server component gate for the role check — but document clearly that every new `/dashboard` sub-route must include the role check or delegate it via the shared layout. Alternatively, store the role in the session JWT/cookie so middleware can read it without a DB call (Better Auth supports custom session fields):

```ts
// middleware.ts — add /auth/role-select to protected matcher
export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/auth/role-select"],
};

// Also redirect unauthenticated users away from role-select:
if (!sessionCookie && pathname.startsWith("/auth/role-select")) {
  return NextResponse.redirect(new URL("/login", request.url));
}
```

---

### CR-02: `role` field is fully client-controlled — any string value can be injected at signup

**File:** `src/lib/auth.ts:40-47`

**Issue:** The Better Auth config sets `role` as an `additionalFields` entry with `input: true`. This means the raw value passed in `body.role` at `auth.api.signUpEmail(...)` is written directly to the database. The server action in `register/actions.ts` validates the role via Zod before calling `signUpEmail`, which is correct. However, because `input: true` is set at the auth config level, anyone who calls the `/api/auth/sign-up/email` endpoint directly (bypassing the server action) can pass any arbitrary string — `"admin"`, `"superuser"`, etc. — and it will be persisted to the `user.role` column. There is no database-level or auth-layer constraint that rejects invalid role values.

**Fix:** Remove `input: true` from the role field config so it cannot be set via the public API at all. Instead, set the role explicitly in the `databaseHooks.user.create.after` hook or accept it only through the validated server action path and write it to the DB directly via Drizzle (as `setRoleAction` already does). If `input: true` must remain for the email signup path, add a `validator` callback in the Better Auth field config to reject non-enum values:

```ts
// src/lib/auth.ts
role: {
  type: "string",
  required: false,
  defaultValue: null,
  input: false, // Never accept role from raw API calls
},
```

Then, after `auth.api.signUpEmail` succeeds in `registerAction`, write the validated role directly:

```ts
// src/app/(auth)/register/actions.ts — after successful signup
await db.update(user).set({ role }).where(eq(user.email, email));
```

---

### CR-03: Hardcoded placeholder `from` address in production email sending path

**File:** `src/lib/auth.ts:25`

**Issue:** The `from` field in the Resend email call is hardcoded as `"Guitar Instruction <noreply@yourdomain.com>"`. When `RESEND_API_KEY` is not `"placeholder"` (i.e., in staging or production), this exact string is passed to Resend. `yourdomain.com` is not a real configured sending domain. Resend will reject the send or deliver to spam, and password reset emails will silently fail (the call is fire-and-forget with `void`, so errors are swallowed entirely).

**Fix:** Use an environment variable for the `from` address and add validation at startup:

```ts
// src/lib/auth.ts
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL;
if (!FROM_EMAIL && process.env.NODE_ENV === "production") {
  throw new Error("RESEND_FROM_EMAIL environment variable is required");
}

// In sendResetPassword:
from: FROM_EMAIL ?? "Guitar Instruction <noreply@yourdomain.com>",
```

The fire-and-forget `void` is intentional for timing-attack prevention but means email delivery failures are invisible. At minimum, add error logging:

```ts
resend.emails.send({ ... }).catch((err) => {
  console.error("[auth] Failed to send password reset email:", err);
});
```

---

### CR-04: Reset password form submits with empty token — silently calls API with `token: ""`

**File:** `src/components/auth/reset-password-form.tsx:30,44-48`

**Issue:** When the user navigates to `/reset-password` without a `?token=` query parameter (e.g., a direct visit, a malformed link, or a link where the token was stripped by a mail client), `searchParams.get("token")` returns `null` and the fallback `?? ""` results in `token = ""`. The form renders normally, the user fills in their new password, and `authClient.resetPassword({ newPassword, token: "" })` is called. Better Auth will return an error for the invalid token, and the form shows the "expired" state — but the UX presents this as "Reset link expired or already used" when the real problem is that the user never had a valid link. There is no guard that shows an appropriate message when no token is present in the URL.

**Fix:** Check for a missing token before rendering the form and show a clear message with a link to request a new reset email:

```tsx
// src/components/auth/reset-password-form.tsx
const token = searchParams.get("token");

if (!token) {
  return (
    <div className="flex flex-col items-center gap-4 py-4 text-center">
      <Link2Off size={24} className="text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        No reset token found. Please request a new reset link.
      </p>
      <Link href="/forgot-password" className="text-sm text-primary underline-offset-4 hover:underline">
        Request a new link
      </Link>
    </div>
  );
}
```

---

### CR-05: `DATABASE_URL` non-null assertion will crash the server at module load with no helpful error

**File:** `src/lib/db/index.ts:5`

**Issue:** `neon(process.env.DATABASE_URL!)` uses a TypeScript non-null assertion. If `DATABASE_URL` is undefined at runtime (missing `.env.local`, wrong deployment config, etc.), `neon()` will receive `undefined` and throw a runtime exception at module import time. This crashes the entire Next.js server process with an unreadable stack trace deep inside the Neon driver, not a clear "DATABASE_URL is not set" message. Every request handler imports `db`, so the entire application becomes unavailable with no actionable error surfaced.

**Fix:** Add an explicit guard with a clear error message before the connection is established:

```ts
// src/lib/db/index.ts
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL environment variable is not set. " +
    "Copy .env.example to .env.local and set a valid Neon connection string."
  );
}
const sql = neon(databaseUrl);
export const db = drizzle({ client: sql, schema });
```

---

## Warnings

### WR-01: `DashboardPage` re-fetches the session independently from `DashboardLayout` — redundant auth check and potential inconsistency

**File:** `src/app/dashboard/page.tsx:15-19`

**Issue:** `DashboardLayout` already calls `auth.api.getSession` and redirects if there is no session or no role. `DashboardPage` calls `auth.api.getSession` again and redirects to `/login` if `!session`. These are two separate network calls to the database per page render (Next.js does not deduplicate cross-component `async` calls). More importantly, `DashboardPage`'s redirect does not check for the role gate — it only redirects on missing session, not on `role === null`. If the layout's role redirect is ever skipped or re-ordered, a `role === null` user could reach the page render. The page also casts `session.user.role as string` (line 21) without any null check, which would produce `"null"` as the string if the check were bypassed.

**Fix:** Remove the session fetch and redirect from `DashboardPage`. The layout already guarantees an authenticated, role-bearing session by the time `children` renders. Pass session data via a React context or layout-level props pattern rather than redundant DB calls:

```tsx
// src/app/dashboard/page.tsx — remove lines 15-19 entirely
// The layout guarantees session and role are valid before this component renders.
// Access role from a server-side context or accept it as a prop.
```

---

### WR-02: `setRoleAction` issues a redirect inside a `try`-less code path — redirect exceptions will surface as unhandled errors in some Next.js versions

**File:** `src/app/(auth)/auth/role-select/actions.ts:24-25`

**Issue:** In Next.js App Router Server Actions, `redirect()` works by throwing a special error (`NEXT_REDIRECT`). If this action were ever called inside a try/catch block (e.g., by a future caller or if Better Auth wraps it), the redirect exception would be caught and swallowed. The current `RoleSelectForm` uses `startTransition` and the result is checked for `"error" in result`, which is fine — but the DB `update` at line 24 is not awaited with error handling. If the DB update fails (network error, constraint violation), the `await` will throw and propagate as an unhandled server error, not a user-visible error response.

**Fix:** Wrap the DB operation in a try/catch and return an error response on failure:

```ts
// src/app/(auth)/auth/role-select/actions.ts
try {
  await db.update(user).set({ role: parsed.data }).where(eq(user.id, session.user.id));
} catch {
  return { error: "Failed to save your role. Please try again." };
}
redirect("/dashboard");
```

---

### WR-03: Active nav item detection is hardcoded to `/dashboard` — all non-root dashboard routes will show the wrong item as active

**File:** `src/components/dashboard/sidebar.tsx:31`, `src/components/dashboard/mobile-nav.tsx:38`

**Issue:** Both `Sidebar` and `MobileNav` compute `isActive` as `item.href === defaultActiveHref` where `defaultActiveHref` is hardcoded to `"/dashboard"`. This means "Students" / "My Lessons" is always shown as the active item regardless of the current URL. When future pages like `/dashboard/lessons` and `/dashboard/resources` are added, the active indicator will always be wrong — the user will never see visual feedback about which section they are in. This is a functional correctness issue, not merely cosmetic, because the active state is also used for focus and accessibility cues (`border-l-[3px] border-primary`).

**Fix:** Use `usePathname()` from Next.js to get the current path, and compare against it:

```tsx
// Both sidebar.tsx and mobile-nav.tsx
import { usePathname } from "next/navigation";

// Inside the component:
const pathname = usePathname();
// In the map:
const isActive = item.href === pathname ||
  (item.href !== "/dashboard" && pathname.startsWith(item.href));
```

Note: `usePathname` requires `"use client"` — both components are already client components.

---

### WR-04: `RegisterForm` redirects to `/dashboard` client-side after registration — bypasses the role gate check in `DashboardLayout`

**File:** `src/components/auth/register-form.tsx:52`

**Issue:** After a successful `registerAction` call, the form calls `router.push("/dashboard")`. The email registration path correctly writes the `role` field to the database (via `auth.api.signUpEmail({ body: { ..., role } })`). However, the timing of when Better Auth creates the session cookie vs. when the `DashboardLayout` reads the session may result in the role field not being immediately present in the session object returned by `getSession`. If the session is created before the role is committed, the layout would redirect the freshly registered user to `/auth/role-select` even though they selected a role. This is a race condition tied to Better Auth's internal session creation order. The correct redirect target for a new email registration is `/dashboard` only if the session is confirmed to carry the role.

Additionally, if `registerAction` returns `{ success: true }` but the Better Auth session was not actually created (e.g., Better Auth returned a user but no cookie was set), pushing to `/dashboard` will result in the middleware immediately redirecting back to `/login`, creating a confusing redirect loop.

**Fix:** After `registerAction` succeeds, trigger a sign-in call (or verify the session exists) before navigating:

```tsx
// src/components/auth/register-form.tsx
if ("success" in result) {
  // Sign in immediately to establish a confirmed session with the role
  const loginResult = await signIn.email({
    email: data.email,
    password: data.password,
    callbackURL: "/dashboard",
  });
  if (loginResult?.error) {
    // Registration succeeded but sign-in failed — redirect to login page
    router.push("/login");
  }
  return;
}
```

---

### WR-05: `GoogleOAuthButton` swallows the loading state on redirect — `loading` is never reset to `false` on success

**File:** `src/components/auth/google-oauth-button.tsx:13,23`

**Issue:** `setLoading(true)` is called when Google sign-in begins. In the success path, `authClient.signIn.social(...)` triggers a browser redirect, so `setLoading(false)` is never called — the component unmounts and the state is irrelevant. This is acceptable. However, in the error catch block at line 25, `setLoading(false)` IS called, which is correct. The problem is if `signIn.social` resolves without error AND without triggering a redirect (an undocumented edge case in Better Auth where the OAuth flow completes but the redirect is not performed), the button remains permanently disabled with a spinner and no error message. The user has no way to retry.

**Fix:** Add a safety `finally` block to ensure loading is always reset:

```tsx
try {
  await authClient.signIn.social({ ... });
} catch {
  setError("Google sign-in failed. Try again or use email and password.");
} finally {
  // Only reset if we didn't redirect (component still mounted)
  setLoading(false);
}
```

---

## Info

### IN-01: Tests do not test actual implementation code — all three test files test locally-defined mocks

**File:** `src/__tests__/auth/password-reset.test.ts`, `src/__tests__/auth/register.test.ts`, `src/__tests__/auth/role.test.ts`

**Issue:** All three test files define their own local Zod schemas and logic inline, explicitly noting they do this "to avoid importing auth.ts which requires a DB connection." As a result, the tests have zero coupling to the actual production schemas in `register/actions.ts` and `role-select/actions.ts`. If someone changes the schema in `actions.ts` — e.g., removes the `role` field, changes the minimum password length to 10, or adds a new required field — the tests will still pass. The `password-reset.test.ts` test for "same response returned whether email exists or not" tests a local function `simulateForgotPasswordSubmit` that trivially returns `"success"` regardless of input; this tests nothing about the actual `ForgotPasswordForm` behavior. The `resetPasswordTokenExpiresIn` test (line 37-41) simply defines a constant and asserts it equals itself.

**Fix:** Export the Zod schemas from the actions files (already done for `registerSchema` in `register/actions.ts`) and import them into the test files. Use Vitest's module mocking (`vi.mock`) to stub the DB and auth calls rather than duplicating schemas:

```ts
// src/__tests__/auth/register.test.ts
import { registerSchema } from "@/app/(auth)/register/actions";

describe("registerSchema", () => {
  it("rejects admin role", () => {
    expect(registerSchema.safeParse({ ..., role: "admin" }).success).toBe(false);
  });
});
```

---

### IN-02: `databaseHooks.user.create.after` is an empty function — dead code

**File:** `src/lib/auth.ts:49-53`

**Issue:** The `after` hook is defined but contains only a comment. Empty hook registrations add noise and could mask a future developer adding logic here without realizing the hook fires on every user creation (including OAuth). If no logic is needed yet, the entire `databaseHooks` block should be removed until it is needed.

**Fix:** Remove the empty hook block until it has real content:

```ts
// Remove entirely:
databaseHooks: {
  user: {
    create: {
      after: async (_user) => {
        // Future: create initial profile record if needed
      },
    },
  },
},
```

---

### IN-03: `teacherStudent` table is created with no unique constraint on `(teacherId, studentId)`

**File:** `src/lib/db/schema.ts:85-97`

**Issue:** The `teacherStudent` join table has no unique constraint on the `(teacherId, studentId)` pair. Duplicate rows representing the same teacher-student relationship can be inserted without any database-level rejection. This will require application-level duplicate checking in Phase 3, which is error-prone and should not be the first line of defense. Adding the constraint now (before data exists) is free.

**Fix:**

```ts
export const teacherStudent = pgTable("teacher_student", {
  // ...columns...
}, (table) => [
  index("ts_teacher_idx").on(table.teacherId),
  index("ts_student_idx").on(table.studentId),
  uniqueIndex("ts_teacher_student_unique").on(table.teacherId, table.studentId),
]);
```

---

### IN-04: `console.log` in production code path behind a string equality check — fragile dev gate

**File:** `src/lib/auth.ts:19-22`

**Issue:** The dev-only email bypass uses `process.env.RESEND_API_KEY === "placeholder"` as a gate. This is a magic string — if the environment variable is accidentally set to `"placeholder"` in a staging or CI environment, password reset URLs will be logged to server output (which may be shipped to a logging service) instead of being emailed. This is an information disclosure risk: reset tokens appearing in logs can be read by anyone with log access.

**Fix:** Use `process.env.NODE_ENV === "development"` as the gate condition instead of the magic string, or use a dedicated boolean env var like `RESEND_DEV_MODE=true`:

```ts
if (process.env.NODE_ENV === "development") {
  console.log(`[DEV] Password reset URL for ${user.email}: ${url}`);
  return;
}
```

---

_Reviewed: 2026-05-10T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
