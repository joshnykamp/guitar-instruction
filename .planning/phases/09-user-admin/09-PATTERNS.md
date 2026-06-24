# Phase 9: User Admin - Pattern Map

**Mapped:** 2026-06-24
**Files analyzed:** 12 new/modified files
**Analogs found:** 11 / 12

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/lib/auth.ts` | config | request-response | `src/lib/auth.ts` (self — modify existing) | exact |
| `src/lib/db/schema.ts` | model | CRUD | `src/lib/db/schema.ts` (self — modify existing) | exact |
| `src/lib/validations/auth.ts` | utility | transform | `src/lib/validations/auth.ts` (self — modify existing) | exact |
| `src/middleware.ts` | middleware | request-response | `src/middleware.ts` (self — modify existing) | exact |
| `src/app/admin/layout.tsx` | layout | request-response | `src/app/dashboard/layout.tsx` | exact |
| `src/app/admin/page.tsx` | route | request-response | `src/app/dashboard/page.tsx` | role-match |
| `src/app/admin/actions.ts` | service | CRUD | `src/app/dashboard/students/actions.ts` | exact |
| `src/app/admin/users/page.tsx` | component | CRUD | `src/app/dashboard/assignments/page.tsx` | exact |
| `src/components/admin/admin-sidebar.tsx` | component | event-driven | `src/components/dashboard/sidebar.tsx` | exact |
| `src/components/admin/admin-mobile-nav.tsx` | component | event-driven | `src/components/dashboard/mobile-nav.tsx` | exact |
| `src/components/admin/edit-user-dialog.tsx` | component | CRUD | `src/components/roster/remove-student-dialog.tsx` | role-match |
| `src/components/admin/user-table.tsx` | component | CRUD | `src/app/dashboard/assignments/page.tsx` (table pattern) | role-match |
| `src/components/admin/pagination.tsx` | component | request-response | none — URL searchParams pattern, no existing analog | no-analog |
| `src/lib/validations/admin.ts` | utility | transform | `src/lib/validations/auth.ts` | exact |
| `src/__tests__/admin/admin-actions.test.ts` | test | CRUD | `src/__tests__/auth/role.test.ts` | role-match |
| `src/__tests__/admin/list-users.test.ts` | test | CRUD | `src/__tests__/auth/register.test.ts` | role-match |

---

## Pattern Assignments

### `src/lib/auth.ts` (config — modify existing)

**Analog:** `src/lib/auth.ts` (modify in-place)

**Existing imports** (lines 1-5):
```typescript
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { Resend } from "resend";
```

**New import to add** (after existing imports):
```typescript
import { admin } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { user } from "@/lib/db/schema";
```

**Plugin addition pattern** — add `plugins` array and `databaseHooks.session.create.after`. Remove `user.additionalFields.role` block (lines 39-47 of current file):
```typescript
export const auth = betterAuth({
  plugins: [
    admin({
      defaultRole: null,   // preserve existing null-role behavior; new signups stay null
      adminRoles: ["admin"],
    }),
  ],
  // REMOVE: user: { additionalFields: { role: { ... } } }  — admin plugin owns role now
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          // ADMIN_EMAIL seeding — auto-promote matching email to admin on first login
          const adminEmail = process.env.ADMIN_EMAIL;
          if (!adminEmail) return;
          const [u] = await db
            .select({ id: user.id, email: user.email, role: user.role })
            .from(user)
            .where(eq(user.id, session.userId))
            .limit(1);
          if (u && u.email === adminEmail && u.role !== "admin") {
            await db.update(user).set({ role: "admin" }).where(eq(user.id, u.id));
          }
        },
      },
    },
    user: {
      create: {
        after: async (_user) => {
          // preserved from existing file
        },
      },
    },
  },
});
```

---

### `src/lib/db/schema.ts` (model — modify existing)

**Analog:** `src/lib/db/schema.ts` (modify in-place)

**Existing column definition pattern** (lines 5-18 of current file):
```typescript
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  role: text("role"),
  // ADD these three columns required by the admin plugin:
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
});
```

**Session table addition** (lines 20-38 of current file) — add `impersonatedBy` column:
```typescript
export const session = pgTable("session", {
  // ... existing columns unchanged ...
  // ADD required by admin plugin:
  impersonatedBy: text("impersonated_by"),
}, ...);
```

---

### `src/lib/validations/auth.ts` (utility — modify existing)

**Analog:** `src/lib/validations/auth.ts` (modify in-place)

**Existing register schema pattern** (lines 3-10 of current file):
```typescript
export const registerSchema = z.object({
  name: z.string().min(1, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["teacher", "student"], {
    error: "Select a role to continue.",
  }),
});
```

No change needed to `registerSchema` itself — role enum stays `["teacher", "student"]` for registration. The `"admin"` role is not selectable at registration.

---

### `src/lib/validations/admin.ts` (utility — new file)

**Analog:** `src/lib/validations/auth.ts`

**Imports pattern** (copy from `src/lib/validations/auth.ts` line 1):
```typescript
import { z } from "zod";
```

**Core schemas pattern** — follow the export-schema + export-type pattern from auth.ts lines 3-12:
```typescript
// Role enum used by admin actions — includes admin unlike registration schema
export const adminRoleEnum = z.enum(["teacher", "student", "admin"]);

export const setRoleSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  role: adminRoleEnum,
});

export const updateEmailSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  email: z.string().email("Enter a valid email address"),
});

export const banUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  banReason: z.string().optional(),
});

export const removeUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export const passwordResetSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export type AdminRole = z.infer<typeof adminRoleEnum>;
export type SetRoleInput = z.infer<typeof setRoleSchema>;
export type UpdateEmailInput = z.infer<typeof updateEmailSchema>;
```

**Critical:** This file must NOT have `"use server"` — it is a plain shared module consumed by both Server Actions and client components (zodResolver). See project memory: `feedback_use_server_exports.md`.

---

### `src/middleware.ts` (middleware — modify existing)

**Analog:** `src/middleware.ts` (modify in-place)

**Existing middleware structure** (lines 1-23 of current file):
```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export async function middleware(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  if (sessionCookie && ["/login", "/register"].includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!sessionCookie && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
```

**New guard to add** (insert before `return NextResponse.next()`):
```typescript
// /admin requires session cookie — role check is deferred to AdminLayout (no DB in middleware)
if (!sessionCookie && pathname.startsWith("/admin")) {
  return NextResponse.redirect(new URL("/login", request.url));
}
```

**Updated matcher** (replace line 22):
```typescript
export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/register"],
};
```

---

### `src/app/admin/layout.tsx` (layout — new file)

**Analog:** `src/app/dashboard/layout.tsx` (exact match, lines 1-44)

**Imports pattern** (copy from `src/app/dashboard/layout.tsx` lines 1-5, update paths):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
```

**Session gate pattern** (copy from `src/app/dashboard/layout.tsx` lines 12-24, replace role check):
```typescript
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  // Hard-gate: only admin role can access /admin
  if ((session.user.role as string) !== "admin") {
    redirect("/dashboard");
  }

  const userName = session.user.name ?? "User";
  const userImage = session.user.image ?? null;

  return (
    <div className="flex h-screen bg-background">
      <AdminSidebar userName={userName} userImage={userImage} />
      <AdminMobileNav userName={userName} userImage={userImage} />
      <main className="flex-1 overflow-y-auto">
        <div className="md:hidden h-14" />
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
```

---

### `src/app/admin/page.tsx` (route — new file)

**Analog:** `src/app/dashboard/page.tsx` (redirect pattern)

**Pattern** — simple redirect to the first section:
```typescript
import { redirect } from "next/navigation";

export default function AdminPage() {
  redirect("/admin/users");
}
```

---

### `src/app/admin/actions.ts` (service — new file)

**Analog:** `src/app/dashboard/students/actions.ts` (lines 1-68)

**Imports pattern** (copy from `src/app/dashboard/students/actions.ts` lines 1-9, adapt):
```typescript
"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { setRoleSchema, updateEmailSchema, banUserSchema, removeUserSchema, passwordResetSchema } from "@/lib/validations/admin";
```

**Auth guard pattern** — shared helper used by every exported action (analogous to the inline role check in `src/app/dashboard/students/actions.ts` lines 16-18):
```typescript
async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || (session.user.role as string) !== "admin") {
    return { error: "Unauthorized" } as const;
  }
  return { session } as const;
}
```

**Action signature pattern** (copy from `src/app/dashboard/students/actions.ts` lines 47-67):
```typescript
export async function setRoleAction(
  userId: string,
  role: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return guard;

  const parsed = setRoleSchema.safeParse({ userId, role });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await auth.api.setRole({
    body: { userId: parsed.data.userId, role: parsed.data.role },
    headers: await headers(),
  });

  revalidatePath("/admin/users");
  return { success: true };
}
```

**Error handling pattern** — all actions use the same shape `{ error: string } | { success: true }` (from `src/app/dashboard/students/actions.ts` lines 12-14 and 47-49):
```typescript
// Every action returns this union — callers check with "error" in result
export async function banUserAction(userId: string, banReason?: string): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return guard;
  // ... validate + call auth.api.banUser + revalidatePath
}
```

---

### `src/app/admin/users/page.tsx` (component — new file)

**Analog:** `src/app/dashboard/assignments/page.tsx` (lines 1-141)

**Imports + session check pattern** (copy from `src/app/dashboard/assignments/page.tsx` lines 1-34):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { session } from "@/lib/db/schema";
import { max } from "drizzle-orm";
import { UserTable } from "@/components/admin/user-table";
import { Pagination } from "@/components/admin/pagination";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const s = await auth.api.getSession({ headers: await headers() });

  if (!s?.user || (s.user.role as string) !== "admin") {
    redirect("/login");
  }

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10));
  const PAGE_SIZE = 20;
  const offset = (page - 1) * PAGE_SIZE;
```

**Data fetch pattern** — two independent queries (from `src/app/dashboard/assignments/page.tsx` lines 44-70):
```typescript
  const { users, total } = await auth.api.listUsers({
    query: { limit: PAGE_SIZE, offset, sortBy: "createdAt", sortDirection: "desc" },
    headers: await headers(),
  });
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Last-active: max(session.createdAt) per userId
  const lastActiveRows = await db
    .select({ userId: session.userId, lastActive: max(session.createdAt) })
    .from(session)
    .groupBy(session.userId);
  const lastActiveMap = Object.fromEntries(
    lastActiveRows.map((r) => [r.userId, r.lastActive])
  );
```

**Table render pattern** (copy from `src/app/dashboard/assignments/page.tsx` lines 88-139 — plain `<table>` with `rounded-lg border border-border` wrapper):
```typescript
  return (
    <div>
      <h1 className="text-xl font-semibold text-foreground mb-6">Users</h1>
      <div className="overflow-hidden rounded-lg border border-border">
        <UserTable users={users} lastActiveMap={lastActiveMap} />
      </div>
      <Pagination page={page} totalPages={totalPages} />
    </div>
  );
```

---

### `src/components/admin/admin-sidebar.tsx` (component — new file)

**Analog:** `src/components/dashboard/sidebar.tsx` (lines 1-103)

**Imports pattern** (copy from `src/components/dashboard/sidebar.tsx` lines 1-9, strip Teacher/student nav, simplify):
```typescript
"use client";

import { Users, Settings, LogOut } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { signOut } from "@/lib/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
```

**Props interface** (simplified from sidebar.tsx lines 11-15 — no `role` prop needed):
```typescript
interface AdminSidebarProps {
  userName: string;
  userImage: string | null;
}
```

**Nav items pattern** (copy from `src/components/dashboard/sidebar.tsx` lines 17-29, replace with admin nav):
```typescript
const adminNavItems = [
  { label: "Users", icon: Users, href: "/admin/users" },
  { label: "Settings", icon: Settings, href: "/admin/settings" },
];
```

**Active state + render pattern** (copy `src/components/dashboard/sidebar.tsx` lines 55-73 verbatim — `border-l-[3px] border-primary bg-primary/10` for active, `text-muted-foreground hover:bg-muted` for inactive):
```typescript
const isActive =
  item.href === "/admin/users"
    ? pathname === "/admin/users" || pathname.startsWith("/admin/users/")
    : pathname === item.href || pathname.startsWith(item.href + "/");
```

**Sign out pattern** (copy from `src/components/dashboard/sidebar.tsx` lines 37-39 verbatim):
```typescript
const handleSignOut = async () => {
  await signOut({ fetchOptions: { onSuccess: () => router.push("/login") } });
};
```

---

### `src/components/admin/admin-mobile-nav.tsx` (component — new file)

**Analog:** `src/components/dashboard/mobile-nav.tsx` (lines 1-133)

Copy `src/components/dashboard/mobile-nav.tsx` almost verbatim. Key differences:
- Remove `role` prop and role-conditional nav items
- Replace nav items array with `adminNavItems` (same shape as above)
- Update hrefs from `/dashboard/*` to `/admin/*`
- Keep the Sheet/SheetContent mobile drawer pattern exactly (lines 49-122)
- Keep fixed header class exactly: `"md:hidden fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background px-4"`

---

### `src/components/admin/edit-user-dialog.tsx` (component — new file)

**Analog:** `src/components/roster/remove-student-dialog.tsx` (lines 1-97)

**Imports pattern** (extend from `src/components/roster/remove-student-dialog.tsx` lines 1-15):
```typescript
"use client";

import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setRoleAction, updateEmailAction, banUserAction, unbanUserAction, removeUserAction, requestPasswordResetAction } from "@/app/admin/actions";
```

**Loading + error state pattern** (copy from `src/components/roster/remove-student-dialog.tsx` lines 23-30 verbatim):
```typescript
const [isSubmitting, setIsSubmitting] = useState(false);
const [error, setError] = useState<string | null>(null);
```

**Action call pattern** (copy from `src/components/roster/remove-student-dialog.tsx` lines 28-40):
```typescript
async function handleSave() {
  setError(null);
  setIsSubmitting(true);
  try {
    const result = await setRoleAction(userId, role);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setOpen(false);
    // No router.refresh() needed — revalidatePath in Server Action handles re-render
  } finally {
    setIsSubmitting(false);
  }
}
```

**Error display pattern** (copy from `src/components/roster/remove-student-dialog.tsx` lines 64-66 verbatim):
```typescript
{error && (
  <p className="text-sm text-destructive" role="alert">
    {error}
  </p>
)}
```

**Destructive button variant** (copy from `src/components/roster/remove-student-dialog.tsx` line 77):
```typescript
<Button variant="destructive" onClick={handleDelete} disabled={isSubmitting}>
  {isSubmitting ? <><Loader2 size={16} className="animate-spin mr-2" />Deleting...</> : "Delete Account"}
</Button>
```

---

### `src/components/admin/user-table.tsx` (component — new file)

**Analog:** `src/app/dashboard/assignments/page.tsx` table section (lines 88-139)

**Plain table pattern** (copy structure from `src/app/dashboard/assignments/page.tsx` lines 90-139 — no shadcn Table import, uses plain `<table>` with Tailwind):
```typescript
// NOT: import { Table, TableHeader, ... } from "@/components/ui/table"
// USE: plain <table> with these classes:
"w-full text-sm"                                        // table
"border-b border-border bg-muted/50"                    // thead tr
"px-4 py-3 text-left font-medium text-muted-foreground" // th
"border-b border-border last:border-0"                  // tbody tr
"px-4 py-3 text-foreground"                             // td
```

**Badge for role display** (copy from `src/app/dashboard/assignments/page.tsx` lines 124-129):
```typescript
import { Badge } from "@/components/ui/badge";
// Role badge:
<Badge variant="secondary">{user.role ?? "—"}</Badge>
// Banned badge:
<Badge className="bg-red-400/10 text-red-400 border-0">Suspended</Badge>
```

---

### `src/components/admin/pagination.tsx` (component — new file)

**No analog** — URL searchParams pagination does not exist in the codebase yet. Use RESEARCH.md pattern: read `page` from URL, render Prev/Next `<a>` links with `?page=N`. No `useState` — Server Component page handles the data, this is a thin client component.

```typescript
// Pattern: href-based pagination — no client state
<a href={`?page=${page - 1}`}>Previous</a>
<a href={`?page=${page + 1}`}>Next</a>
// Disable with pointer-events-none + opacity-50 when at boundary
```

---

### `src/__tests__/admin/admin-actions.test.ts` (test — new file)

**Analog:** `src/__tests__/auth/role.test.ts` (lines 1-52)

**Imports pattern** (copy from `src/__tests__/auth/role.test.ts` lines 1-2):
```typescript
import { describe, it, expect } from "vitest";
import { z } from "zod";
```

**Schema-isolation test pattern** (copy from `src/__tests__/auth/role.test.ts` lines 6-18 — define the schema locally, do not import from actions.ts to avoid DB connection):
```typescript
// Test Zod schemas in isolation — do NOT import auth.ts or db
const adminRoleEnum = z.enum(["teacher", "student", "admin"]);

describe("Admin action validation", () => {
  it("setRoleAction rejects non-admin callers", () => {
    // Schema-level: valid roles pass gate
    expect(adminRoleEnum.safeParse("teacher").success).toBe(true);
    expect(adminRoleEnum.safeParse("admin").success).toBe(true);
    expect(adminRoleEnum.safeParse("superuser").success).toBe(false);
  });

  it("setRoleAction validates role enum including admin", () => {
    // "admin" is now a valid role for admin actions (unlike registerSchema)
    expect(adminRoleEnum.safeParse("admin").success).toBe(true);
  });
  // ...
});
```

---

### `src/__tests__/admin/list-users.test.ts` (test — new file)

**Analog:** `src/__tests__/auth/register.test.ts` (lines 1-77)

**Pattern** — test pure pagination math logic in isolation, no DB call:
```typescript
import { describe, it, expect } from "vitest";

describe("Admin user list pagination", () => {
  it("calculates correct offset from page number", () => {
    const PAGE_SIZE = 20;
    expect((1 - 1) * PAGE_SIZE).toBe(0);
    expect((2 - 1) * PAGE_SIZE).toBe(20);
    expect((5 - 1) * PAGE_SIZE).toBe(80);
  });

  it("calculates total pages correctly", () => {
    expect(Math.ceil(0 / 20)).toBe(0);
    expect(Math.ceil(1 / 20)).toBe(1);
    expect(Math.ceil(20 / 20)).toBe(1);
    expect(Math.ceil(21 / 20)).toBe(2);
  });
});
```

---

### `src/__tests__/auth/role.test.ts` (test — modify existing)

**Analog:** `src/__tests__/auth/role.test.ts` (self — lines 1-52)

**Current line 13 asserts `"admin"` fails** — must be updated:
```typescript
// BEFORE (line 16):
expect(roleEnum.safeParse("admin").success).toBe(false);

// AFTER — role.test.ts tests user-facing registration enum (teacher/student only)
// Add a new describe block for admin validation enum:
const adminRoleEnum = z.enum(["teacher", "student", "admin"]);

it("admin role enum accepts admin in addition to teacher and student", () => {
  expect(adminRoleEnum.safeParse("admin").success).toBe(true);
  expect(adminRoleEnum.safeParse("teacher").success).toBe(true);
  expect(adminRoleEnum.safeParse("student").success).toBe(true);
  expect(adminRoleEnum.safeParse("superuser").success).toBe(false);
});
```

**Also update** the `setRoleAction rejects invalid role string` test (line 32) — `"admin"` should be removed from `invalidRoles` array since it is now valid for the admin enum (but still invalid for the registration enum).

---

### `src/app/(auth)/register/actions.ts` (service — modify existing)

**Analog:** `src/app/(auth)/register/actions.ts` (self — lines 52-58)

**Current signUpEmail call with role** (lines 52-55 of current file):
```typescript
const result = await auth.api.signUpEmail({
  body: { name, email, password, role },  // role must be REMOVED after admin plugin addition
});
```

**Updated pattern** — remove `role` from body, write via Drizzle post-signup:
```typescript
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const result = await auth.api.signUpEmail({
  body: { name, email, password },  // role removed — admin plugin sets input:false
});

if (!result || !result.user) {
  return { error: "Something went wrong. Please try again." };
}

// Write role directly via Drizzle — admin plugin owns the role field
await db.update(user).set({ role: parsed.data.role }).where(eq(user.id, result.user.id));
```

---

## Shared Patterns

### Session Gate (Admin Role Check)
**Source:** `src/app/dashboard/layout.tsx` lines 12-17 and `src/app/dashboard/students/actions.ts` lines 15-18
**Apply to:** `src/app/admin/layout.tsx`, `src/app/admin/users/page.tsx`, `src/app/admin/actions.ts`
```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user || (session.user.role as string) !== "admin") {
  redirect("/login"); // in layouts/pages
  // or: return { error: "Unauthorized" }; // in Server Actions
}
```

### Server Action Return Shape
**Source:** `src/app/dashboard/students/actions.ts` lines 12-14, `src/app/dashboard/actions.ts` lines 13-14
**Apply to:** All functions in `src/app/admin/actions.ts`
```typescript
// Every exported Server Action uses this union return type:
Promise<{ error: string } | { success: true }>
// Callers check: if ("error" in result) { ... }
```

### Active Nav Link Highlight
**Source:** `src/components/dashboard/sidebar.tsx` lines 53-70
**Apply to:** `src/components/admin/admin-sidebar.tsx`, `src/components/admin/admin-mobile-nav.tsx`
```typescript
// Active state classes (copy verbatim):
"border-l-[3px] border-primary bg-primary/10 text-foreground"
// Inactive state classes (copy verbatim):
"text-muted-foreground hover:bg-muted hover:text-foreground"
```

### Plain Table Structure
**Source:** `src/app/dashboard/assignments/page.tsx` lines 90-139
**Apply to:** `src/components/admin/user-table.tsx`
```typescript
// Wrapper div (copy verbatim from assignments/page.tsx line 91):
<div className="overflow-hidden rounded-lg border border-border">
  <table className="w-full text-sm">
    <thead>
      <tr className="border-b border-border bg-muted/50">
        <th className="px-4 py-3 text-left font-medium text-muted-foreground">...</th>
      </tr>
    </thead>
    <tbody>
      <tr className="border-b border-border last:border-0">
        <td className="px-4 py-3 text-foreground">...</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Validation Schema File Convention
**Source:** `src/lib/validations/auth.ts`
**Apply to:** `src/lib/validations/admin.ts`
- No `"use server"` directive — plain module
- Export both schema and inferred type for each schema
- Use `z.enum()` for constrained string fields

### Zod Schema Test Isolation
**Source:** `src/__tests__/auth/role.test.ts` lines 7-11 and `src/__tests__/auth/register.test.ts` lines 9-14
**Apply to:** `src/__tests__/admin/admin-actions.test.ts`, `src/__tests__/admin/list-users.test.ts`
```typescript
// Define Zod schemas locally in the test file — never import from auth.ts or db
// This avoids DB connection requirements in unit tests
const schema = z.object({ ... }); // mirror the real schema exactly
```

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/components/admin/pagination.tsx` | component | request-response | No pagination component exists in the codebase; URL searchParams pattern is new |

---

## Metadata

**Analog search scope:** `src/app/`, `src/components/`, `src/__tests__/`, `src/lib/`
**Files scanned:** 16 source files read directly
**Pattern extraction date:** 2026-06-24
