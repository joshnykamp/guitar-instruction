# Roadmap: Guitar Instruction Platform

## Overview

Six phases deliver the core product loop from the inside out. Phase 1 establishes the irreversible foundation — authentication, role separation, and the dark theme that must be correct from the start. Phase 2 ships the full lesson delivery vertical (create → assign → view → complete) in one phase to avoid content-before-flow rework. Phase 3 adds the student onboarding paths (invite and self-register) and roster management. Phase 4 gives teachers visibility into engagement and completion. Phases 5 and 6 add the interactive practice tools — chord timer with score persistence, then the canvas-based fretboard explorer and quiz.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Auth and Dark Theme Foundation** - Authentication, role separation, TeacherStudent join table, dark theme baseline (completed 2026-05-11)
- [x] **Phase 2: Lesson Content and Delivery Slice** - Full assign→view→complete vertical: lesson CRUD, assignment, student view, mark-complete (completed 2026-05-11)
- [ ] **Phase 3: Roster and Student Onboarding** - Teacher roster management, invite links, student self-registration with join codes
- [x] **Phase 4: Progress Tracking** - Teacher visibility into lesson completion and per-student summaries (completed 2026-05-14)
- [ ] **Phase 5: Chord Change Timer** - Chord picker, 60-second timer, score persistence and history
- [ ] **Phase 6: Fretboard Tool** - react-konva fretboard canvas, explore mode, quiz mode with feedback
- [x] **Phase 7: Metronome** - Interactive metronome on the practice page with BPM control and start/stop (completed 2026-05-18)
- [ ] **Phase 8: Chord Diagrams** - Chord diagram library with picker UI; teachers attach named chord shapes to lessons; students see rendered fretboard diagrams
- [x] **Phase 9: User Admin** - Admin dashboard to view all user accounts, manage roles, suspend/delete accounts, reset emails and passwords, and review account activity (completed 2026-12-08)
- [ ] **Phase 10: Lesson Conversations** - Threaded Q&A on lessons: students ask questions, teachers are notified, teachers reply with text or a YouTube video link

## Phase Details

### Phase 1: Auth and Dark Theme Foundation

**Goal**: Users can create accounts with distinct roles, authenticate, and experience the dark theme consistently throughout the app
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, UI-01, UI-02
**Success Criteria** (what must be TRUE):

  1. User can sign up with email/password and receive a role (teacher or student) at account creation
  2. User can sign in with Google OAuth and land in the correct role-scoped area
  3. User can reset a forgotten password via an email link and regain access
  4. User session persists across browser refresh without re-authentication
  5. All pages render with the dark theme — no light-background leakage in browser defaults, third-party embeds, or file inputs

**Plans**: 5 plans
Plans:

- [x] 01-01-PLAN.md — Walking Skeleton (Next.js, Tailwind, shadcn, Drizzle+Neon, Better Auth, dark theme, vitest stubs)
- [x] 01-02-PLAN.md — Email/password auth vertical (registration with role, login, session, sign-out)
- [x] 01-03-PLAN.md — Password reset vertical (forgot-password, reset-password, Resend)
- [x] 01-04-PLAN.md — Google OAuth vertical (OAuth button, role-select gate)
- [x] 01-05-PLAN.md — Dashboard + dark theme (role-contextual nav, responsive layout, theme toggle)

**UI hint**: yes

### Phase 2: Lesson Content and Delivery Slice

**Goal**: A teacher can create a structured lesson, assign it to a student, and the student can open and complete it — the full core product loop is operational
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: LESS-01, LESS-02, LESS-03, LESS-04, LESS-05, LESS-06, LESS-07, LESS-08, STUD-01, STUD-02, STUD-03, STUD-04
**Success Criteria** (what must be TRUE):

  1. Teacher can create a lesson with a title and ordered sections (notes, YouTube embed, tab content, practice goals), then edit or delete it
  2. Teacher can assign a created lesson to an individual student and view the full assignment history
  3. Student can see a list of their assigned lessons and open any lesson to read its full content
  4. Student can mark a lesson as complete, and the completion is recorded with a timestamp
  5. Student can view their own chord timer score history from within the student area

**Plans**: 5 plans
Plans:

- [x] 02-01-PLAN.md — Schema, validations, tests, UploadThing route, TanStack Query provider, schema push
- [x] 02-02-PLAN.md — Lesson creation vertical (builder UI, Server Action, lesson list, lesson detail)
- [x] 02-03-PLAN.md — Assignment vertical (assign form, add-student-by-email, assignment history)
- [x] 02-04-PLAN.md — Student view vertical (lesson list, tabbed detail, mark-complete with optimistic UI)
- [x] 02-05-PLAN.md — Lesson edit/delete + sidebar navigation fix

**UI hint**: yes

### Phase 3: Roster and Student Onboarding

**Goal**: Teachers have a complete roster workflow — invite students, view and manage the roster — and students can self-register and connect to a teacher
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: ROST-01, ROST-02, ROST-03, ROST-04, ROST-05
**Success Criteria** (what must be TRUE):

  1. Teacher can generate a shareable invite link and a student joining via that link is added to the teacher's roster
  2. Student can self-register and connect to a specific teacher using a join code
  3. Teacher can view their full student roster with all currently connected students listed
  4. Teacher can remove a student from their roster, ending the teacher-student relationship
  5. Teacher can view a specific student's chord timer score history from the roster view

**Plans**: 5 plans
Plans:
**Wave 1**

- [x] 03-01-PLAN.md — Schema + validations + tests (teacherInvite table, uniqueIndex, joinCodeSchema, generateJoinCode)
- [x] 03-02-PLAN.md — Teacher roster page (invite link block, student card grid, remove dialog, sidebar fix)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 03-03-PLAN.md — Student join flow (public /join/[code] redirect, /dashboard/join page, register form extension)

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 03-04-PLAN.md — Student detail page (IDOR-protected detail view, score history table stub)

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 03-05-PLAN.md — Schema push + full verification + manual walkthrough

**UI hint**: yes

### Phase 4: Progress Tracking

**Goal**: Teachers can see which students have engaged with and completed each lesson, and review per-student completion summaries
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: PROG-01, PROG-02
**Success Criteria** (what must be TRUE):

  1. Teacher can view a lesson and see which students completed it and when (with timestamps)
  2. Teacher can pull up a per-student summary showing all assigned lessons and their current completion status

**Plans**: 1 plan
Plans:

- [x] 04-01-PLAN.md — Assigned Lessons section on student detail page (query + table + empty state)

**UI hint**: yes

### Phase 5: Chord Change Timer

**Goal**: Any logged-in user can run a timed chord-change session, save their score, and track improvement over time
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: CHOR-01, CHOR-02, CHOR-03, CHOR-04, CHOR-05, CHOR-06, CHOR-07
**Success Criteria** (what must be TRUE):

  1. Logged-in user can choose a chord pair or a chord sequence (3–4 chords) from a full standard library (majors, minors, 7ths) to start a session
  2. Timer runs for 60 seconds; after it ends the user enters their change count and saves the session with chord context and timestamp
  3. User can view their score history grouped by chord combination and see improvement over time

**Plans**: 3 plans
Plans:
**Wave 1**

- [x] 05-01-PLAN.md — Chord library, Zod schema, unit tests, Server Action, practice page scaffold, navigation wiring

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 05-02-PLAN.md — ChordTimerClient state machine (picker, running, entry, saved) + practice page wiring

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 05-03-PLAN.md — ScoreHistoryTable real data rendering + ROST-05 student detail page query

**UI hint**: yes

### Phase 6: Fretboard Tool

**Goal**: Any logged-in user can explore the guitar fretboard by clicking to reveal notes, and test their knowledge in quiz mode with immediate feedback
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: FRET-01, FRET-02, FRET-03, FRET-04, FRET-05
**Success Criteria** (what must be TRUE):

  1. Logged-in user can view a standard 6-string, 12-fret guitar neck rendered correctly on both desktop and mobile without horizontal overflow
  2. In explore mode, clicking any fret position reveals the note name for that position
  3. In quiz mode, the fretboard is blank and the user types or selects a note for each position and receives immediate right/wrong feedback
  4. User can switch between explore and quiz mode within the same session without losing their place

**Plans**: 2 plans
Plans:
**Wave 1**

- [x] 06-01-PLAN.md — Fretboard data module, unit tests, react-konva install, canvas rendering, page Tabs integration

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 06-02-PLAN.md — NotePicker overlay, quiz interaction flow, mode switching, visual verification

**UI hint**: yes

### Phase 7: Metronome

**Goal**: Any logged-in user can use an interactive metronome on the practice page to keep time while practicing
**Depends on**: Phase 6
**Requirements**: METRO-01
**Success Criteria** (what must be TRUE):

  1. Logged-in user can set a BPM and start/stop a metronome that clicks on each beat

**Plans**: 2 plans
Plans:
**Wave 1**

- [x] 07-01-PLAN.md — Slider install, unit tests, MetronomeClient UI, practice page tab wiring

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 07-02-PLAN.md — Web Audio lookahead scheduler, visual beat sync, AudioContext lifecycle

**UI hint**: yes

### Phase 8: Chord Diagrams

**Goal**: Teachers can attach chord diagrams to lessons from a built-in chord library, and students see rendered fretboard grid diagrams (finger positions, open strings, muted strings) for each chord
**Depends on**: Phase 2
**Requirements**: CHORD-DIAG-01, CHORD-DIAG-02, CHORD-DIAG-03, CHORD-DIAG-04
**Success Criteria** (what must be TRUE):

  1. Teacher can open a chord picker while editing a lesson and select one or more named chord shapes (e.g., D major, A minor, G major) from a standard library
  2. Selected chords are saved with the lesson and displayed to both teacher and student as rendered fretboard grid diagrams showing finger numbers, open strings (O), and muted strings (X)
  3. Chord diagrams render correctly on mobile without overflow
  4. Teacher can remove individual chord diagrams from a lesson

**Plans**: 2 plans
Plans:
**Wave 1**

- [x] 08-01-PLAN.md — Chord library data module, SVG diagram components, validation schema extension, unit tests

**Wave 2** *(blocked on Wave 1 completion)*

- [ ] 08-02-PLAN.md — ChordPicker builder integration, lesson detail ChordDiagramRow insertion, visual verification

**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Auth and Dark Theme Foundation | 5/5 | Complete   | 2026-05-11 |
| 2. Lesson Content and Delivery Slice | 5/5 | Complete   | 2026-05-11 |
| 3. Roster and Student Onboarding | 0/5 | In progress | - |
| 4. Progress Tracking | 1/1 | Complete   | 2026-05-14 |
| 5. Chord Change Timer | 0/3 | Not started | - |
| 6. Fretboard Tool | 0/2 | Not started | - |
| 7. Metronome | 2/2 | Complete   | 2026-05-18 |
| 8. Chord Diagrams | 1/2 | In Progress|  |
| 9. User Admin | 0/3 | Not started | - |
| 10. Lesson Conversations | 0/0 | Not started | - |

### Phase 9: User Admin

**Goal**: An admin can view all user accounts, change roles, suspend or delete accounts, reset emails and passwords, and review account activity
**Depends on**: Phase 1
**Requirements**: ADMIN-01, ADMIN-02, ADMIN-03, ADMIN-04, ADMIN-05
**Success Criteria** (what must be TRUE):

  1. Admin can view a paginated list of all user accounts showing name, email, role, and last-active timestamp
  2. Admin can change a user's role (teacher ↔ student) and the change takes effect immediately
  3. Admin can suspend (disable login) or permanently delete a user account
  4. Admin can update the email address or reset the password for any user account
  5. Admin dashboard is only accessible to accounts with the admin role — no other role can reach it

**Plans**: 3 plans
Plans:
**Wave 1**

- [x] 09-01-PLAN.md — Admin plugin setup, schema extension, middleware protection, register fix, validation schemas, tests, schema push

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 09-02-PLAN.md — Admin layout, sidebar, mobile nav, users page with paginated table and last-active

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 09-03-PLAN.md — Server Actions (role change, ban, unban, delete, email update, password reset) + Edit User dialog

**UI hint**: yes

### Phase 10: Lesson Conversations

**Goal**: Students can ask questions on a lesson and teachers are notified; teachers can reply with text or a YouTube video link, creating a threaded Q&A attached to each lesson
**Depends on**: Phase 2
**Requirements**: CONV-01, CONV-02, CONV-03, CONV-04, CONV-05
**Success Criteria** (what must be TRUE):

  1. Student can post a text question on any assigned lesson they can view
  2. Teacher receives an email notification when a student posts a question on one of their lessons
  3. Teacher can reply to a question with text and/or a YouTube video link
  4. Student and teacher can both see the full conversation thread for a lesson
  5. Conversation thread is only visible to the teacher who owns the lesson and the student it is assigned to

**Plans**: 0 plans

Plans:
- [ ] TBD

**UI hint**: yes
