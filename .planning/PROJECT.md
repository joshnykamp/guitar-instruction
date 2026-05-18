# Guitar Instruction Platform

## What This Is

A web-based platform for guitar teachers to manage students and share structured lesson content — notes, YouTube videos, tabs, and practice goals. Students get accounts through teacher invite or self-registration, and the platform includes interactive learning tools (chord change timer, fretboard explorer/quiz) available to all logged-in users.

## Core Value

A teacher can share a complete, structured lesson with a student in one place — video, tab, notes, and practice goals — and track whether the student engaged with it.

## Requirements

### Validated

- [x] Email/password registration with teacher/student role selection — Validated in Phase 01
- [x] Google OAuth sign-in with new-user role-select gate — Validated in Phase 01
- [x] Password reset via email (Resend) — Validated in Phase 01
- [x] Session-based authentication with middleware-protected routes — Validated in Phase 01
- [x] Dark mode throughout (hard requirement) via Tailwind v4 + next-themes — Validated in Phase 01
- [x] Role-contextual dashboard with sidebar navigation — Validated in Phase 01

### Active

- [ ] Teachers can create accounts and manage a roster of students
- [ ] Teachers can invite students or students can self-register and connect to a teacher
- [ ] Teachers can create structured lessons with: written notes, YouTube video embeds, tab notation (text/image/file), and practice goals
- [ ] Teachers can assign lessons to individual students or groups
- [ ] Students can view their assigned lessons and mark them complete
- [ ] Teachers can see which lessons each student has viewed/completed
- [ ] Logged-in users can access a Chord Change Timer: pick two chords or a sequence, count changes in 60 seconds, save scores, and track improvement over time
- [x] Logged-in users can access a Fretboard Tool: explore mode (click to reveal notes) and quiz mode (fill in notes from memory, get feedback) — Validated in Phase 06
- [ ] Modern dark theme UI throughout

### Out of Scope

- Public access (no login) to any feature — resources require an account
- Monetization / billing — free for all users in v1
- Mobile apps — browser-only in v1; app support planned for future
- Video hosting / uploads — teachers link to YouTube only
- Built-in tab playback (Guitar Pro player) — tabs are text, images, or file downloads

## Context

- Primary users: guitar teachers (account owners) and their students (sub-accounts)
- Teachers have a many-to-many relationship with students over time
- Resources page (chord timer + fretboard tool) serves all logged-in users as practice utilities
- Chord timer tracks improvement data per user over time — needs persistence
- Fretboard tool is stateless (no progress to save) but has two modes
- Target: browser-first, with future mobile app consideration — keep architecture clean

## Constraints

- **Platform**: Browser-only in v1
- **Video**: No video hosting — YouTube embeds only (keeps storage costs and complexity low)
- **Monetization**: None in v1 — no billing infrastructure needed
- **Theme**: Dark mode throughout (this is a hard requirement, not a preference)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Logged-in only for resources | Saves chord timer scores per user; enables future personalization | — Pending |
| Teacher invites OR self-signup | Reduces friction for both teacher and student onboarding | — Pending |
| YouTube embeds only (no upload) | Avoids video hosting cost and complexity in v1 | — Pending |
| Mixed tab formats (text/image/file) | Teachers work differently; don't force one format | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

## Current State

Phase 07 (metronome) complete — 2026-05-18. Drift-free Web Audio metronome at /dashboard/practice (Metronome tab): BPM slider 40–240, time signature selector (3/4, 4/4, 6/8), beat indicator dots with downbeat accent (1100Hz vs 880Hz), lookahead scheduler (25ms/100ms-ahead), rAF visual sync, iOS/Chrome autoplay handling, tab-persistence via forceMount. 20 unit tests. METRO-01 satisfied. Last phase in v1.0 milestone.

Phase 05 (chord-change-timer) complete — 2026-05-14. Chord change timer fully operational at /dashboard/practice: 108-chord library (4 groups), Pair/Sequence picker, 60-second countdown, score persistence via Server Action, and score history accordion. Teacher student detail page now shows real chord timer scores (ROST-05 satisfied). 11/11 must-haves verified, 3 human UAT items approved by user.

Phase 04 (progress-tracking) complete — 2026-05-14. "Assigned Lessons" section added to student detail page: server-side Drizzle query (innerJoin lesson + leftJoin lessonCompletion), scoped by teacher+student, ordered newest-first. Table shows linked lesson title, assigned date, and status badge (emerald=completed, secondary=in-progress). Empty state with BookOpen icon. 6/6 must-haves verified, IDOR-safe. Requirements PROG-01 and PROG-02 satisfied.

Phase 02 (lesson-content-and-delivery-slice) complete — 2026-05-11. Full teacher/student lesson loop operational: teachers create lessons with ordered sections (notes, YouTube embed, ASCII tab, Guitar Pro upload, practice goals), assign them to students, students view tabbed lesson detail and mark complete with optimistic update. Edit/delete, assignment history, and sidebar navigation with pathname-based active state also delivered. 12/12 must-haves verified, 33 automated tests passing, 6 human UAT items pending (browser-interactive flows).

Phase 01 (auth-and-dark-theme-foundation) complete — 2026-05-11. Full auth stack operational: email/password, Google OAuth, password reset, role-contextual dashboard, dark mode enforced throughout.

---
*Last updated: 2026-05-18 after Phase 07 completion*
