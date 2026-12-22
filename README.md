# Guitar Instruction Platform

A web app where guitar teachers manage students and share structured lessons: notes, YouTube videos, tabs and practice goals. Dark mode throughout.

## Features

- **Accounts**: email/password or Google sign-in, password reset by email. Users pick a teacher or student role.
- **Roster**: teachers share a join link or code (`/join/<code>`); students connect through it.
- **Lessons**: teachers write lessons with notes, YouTube embeds, tabs (text, image or file) and practice goals, then assign them to students.
- **Assignments**: students see their lessons and mark them complete; teachers see who viewed and completed what.
- **Lesson Q&A** (flag `lesson-qa`): students ask questions on an assigned lesson.
- **Practice tools**: chord change timer with saved scores, fretboard explorer and quiz, metronome.
- **Admin**: admins manage all users at `/admin`. The `ADMIN_EMAIL` account becomes an admin on first login. With flag `admin-view-as` an admin can switch the dashboard to Teacher mode and create lessons, a roster and assignments under their own account.

Stack: Next.js 16, React 19, Better Auth, Neon Postgres with Drizzle, UploadThing, Tailwind 4 with shadcn/ui, Resend, GrowthBook.

## Getting started

```bash
npm ci
# copy .env.local from the main checkout, or create it with:
# DATABASE_URL, BETTER_AUTH_SECRET, NEXT_PUBLIC_APP_URL, RESEND_API_KEY,
# GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ADMIN_EMAIL,
# GROWTHBOOK_CLIENT_KEY (optional), GROWTHBOOK_API_HOST (self-hosted only)
npm run migrate
npm run dev
```

Open http://localhost:3000.

Checks (the same as CI, `factory/checks.sh`):

```bash
npx biome lint . && npx tsc --noEmit && npx vitest run && npx next build
```

## Database migrations

Change `src/lib/db/schema.ts`, run `npx drizzle-kit generate` and commit the new file in `drizzle/`. Never use `drizzle-kit push`.

- Dev: `npm run migrate`
- Production: runs on every production deploy (`vercel.json`). By hand: `npm run migrate:prod` (reads `.env.production`).

## Feature flags

Every new feature ships behind a GrowthBook flag; bug fixes and maintenance don't.

- Register the key in `src/lib/flags.ts` (alphabetical, one-line description).
- Check it on the server with `await isEnabled("<key>", session.user)` in the feature's pages, Server Actions and route handlers.
- Try it locally with `FLAGS_ON=<key> npx next dev`.
- Release by turning it on in GrowthBook. Turn it off to roll back.
- Migrations aren't flagged, so a flagged feature may only add tables or nullable columns.

## Software factory

The factory turns GitHub issues into merged PRs, run from Claude Code. Each issue labeled `factory` goes through:

```
intake → spec → build → gate (checks.sh) → review → approve → merge
```

Intake accepts, rejects or asks the author for more info, and gives every feature a flag (`flag:<key>` label). Each job builds in its own worktree (`.worktrees/<job-id>`) on branch `factory/<job-id>`, with one PR per issue and at most 3 build rounds. A job that can't pass ends up labeled `factory:needs-human`.

### Using it

1. File an issue and add the `factory` label (or let the factory file it, see below).
2. In Claude Code, from the repo root, run one of:

| Command | What it does |
|---|---|
| `/factory run` | Work every open `factory` issue, 3 at a time. Also resumes stopped jobs. |
| `/factory run <n>` | Run issue `#<n>` now. |
| `/factory <anything>` | Talk to the factory: ask about status or cost, give feedback on an escalated job, answer an intake question, reject a job, or describe a new feature to file and build. |

3. When the run ends, review what waits on you:
   - **`needs-human` PRs**: merge to approve, or reply with `/factory <feedback>` to start another round.
   - **`needs-info` issues**: answer the question on the issue (or through `/factory`), then `/factory run`.

State lives in files, so an interrupted run picks up where it stopped on the next `/factory run`.

### Files

- `factory/config.json`: concurrency, rounds, labels, model routing.
- `factory/checks.sh`: the checks the gate and CI run.
- `factory/bin/`: `job` (the only writer of job state), `gate`, `route`.
- `factory/jobs/<job-id>/` (gitignored): each job's issue, intake, spec, build notes, reviews and decision.
- `.claude/skills/factory/SKILL.md`: the full orchestration rules.

Dashboard: `cd factory && python3 -m http.server`, then open http://localhost:8000/dashboard.html.
