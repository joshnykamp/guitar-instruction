# Phase 1 — Walking Skeleton

**Proves:** App scaffolds, routes, DB connects, dark theme renders

## What the skeleton delivers

- [ ] Next.js 16.x project initialized with TypeScript
- [ ] Tailwind CSS v4 configured
- [ ] shadcn/ui initialized (New York theme, dark)
- [ ] Drizzle + Neon HTTP driver connected (schema push succeeds)
- [ ] Root layout with ThemeProvider (next-themes, defaultTheme="dark")
- [ ] `color-scheme: dark` on `<html>` (suppressHydrationWarning)
- [ ] /login route renders (shadcn Card, dark background)
- [ ] Dev server runs at localhost:3000 without errors

## Architectural decisions recorded

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Framework | Next.js 16.x App Router | Server Components + Server Actions; co-located routing |
| Database | Neon (serverless Postgres) via HTTP driver | Auto-suspend free tier; no connection pool management |
| ORM | Drizzle ORM 0.45.x | TypeScript-first, native Neon HTTP support, lightweight |
| Auth | Better Auth 1.6.x (NO org plugin) | TypeScript-first; `user.additionalFields.role` for teacher/student distinction |
| CSS | Tailwind CSS v4 + shadcn/ui (New York, dark) | Native CSS layers; no config file needed for dark mode |
| Theme | next-themes 0.4.x, defaultTheme="dark", enableSystem=false | Prevents FOUC; `color-scheme: dark` inline on html |
| Linting | Biome | Single tool for lint + format; zero-config TypeScript/React |
| Testing | Vitest + @testing-library/react | Native ESM, fast; compatible with Server Action testing |
| Email | Resend 6.12.x | Simple API for password reset emails; generous free tier |

## Directory layout (established by skeleton)

```
src/
  app/
    (auth)/login/page.tsx          # First real route
    api/auth/[...all]/route.ts     # Better Auth handler
    layout.tsx                     # Root: ThemeProvider + color-scheme
    globals.css                    # Tailwind v4 + shadcn CSS vars
  lib/
    auth.ts                        # Better Auth server config
    auth-client.ts                 # Better Auth client config
    db/
      index.ts                     # Drizzle + Neon HTTP instance
      schema.ts                    # All tables (user, session, account, verification, teacherStudent)
  components/
    ui/                            # shadcn components (card, button, input, label)
  middleware.ts                    # Auth route protection (cookie-only check)
drizzle.config.ts                  # Drizzle Kit config
vitest.config.ts                   # Vitest setup
biome.json                         # Biome linter config
```

## How to verify

`npm run dev` -> open localhost:3000 -> page loads dark, no compile errors, `/login` route renders a shadcn Card on dark background.

`npx drizzle-kit push` -> schema pushed to Neon without errors.

`npx vitest run` -> test stubs execute (expected: all pending/skipped).
