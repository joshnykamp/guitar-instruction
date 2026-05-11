# Domain Pitfalls

**Domain:** Guitar instruction SaaS — teacher/student platform with interactive tools
**Researched:** 2026-05-10

---

## Critical Pitfalls

Mistakes that cause rewrites, data breaches, or fundamental architecture breakage.

---

### Pitfall 1: Flat Role Model — Teacher and Student as Simple Booleans

**What goes wrong:** Storing role as a single `role: 'teacher' | 'student'` field on the User record. This collapses when a user is both (a teacher who also takes lessons), when a student needs to be connected to a *specific* teacher rather than all teachers, and when access to a lesson must be scoped to a particular teacher-student relationship rather than platform-wide.

**Why it happens:** It feels simpler at schema design time. A boolean `isTeacher` or an enum `role` seems sufficient for "two kinds of users." The many-to-many relationship between teachers and students over time is underestimated.

**Consequences:** Queries like "which lessons can this student see?" become impossible to answer correctly without a join table. Adding a second teacher for a student requires a schema migration. A teacher accidentally sees lessons created by a different teacher.

**Prevention:** Model the teacher-student relationship as an explicit join table (`TeacherStudent` or `Enrollment`) from day one. The `User` table gets a `role` field for account type, but authorization logic operates on the relationship record, not the role alone. Use Prisma's explicit many-to-many pattern with a dedicated model that can carry metadata (enrollment date, active/inactive status).

```prisma
model TeacherStudent {
  id         String   @id @default(cuid())
  teacherId  String
  teacher    User     @relation("TeacherEnrollments", fields: [teacherId], references: [id])
  studentId  String
  student    User     @relation("StudentEnrollments", fields: [studentId], references: [id])
  createdAt  DateTime @default(now())
  active     Boolean  @default(true)
  @@unique([teacherId, studentId])
}
```

**Warning signs:** Queries filtering lessons with just `WHERE userId = ?` without a relationship check. Any route handler that trusts `user.role === 'teacher'` to grant access to all lesson data platform-wide.

**Phase:** Address in Phase 1 (auth + data model). Cannot be retrofitted cheaply.

---

### Pitfall 2: IDOR — Students Accessing Other Students' Lesson Data

**What goes wrong:** API routes that look up a lesson by ID without verifying the requester has a legitimate relationship to it. A student who guesses or enumerates lesson IDs can view lessons assigned to other students, or lessons they were never assigned.

**Why it happens:** Developers write `GET /lessons/:id` and verify only that the user is authenticated. The authorization check ("is this lesson assigned to me?") is added as an afterthought or forgotten entirely.

**Consequences:** Privacy breach between students. A student can read another student's practice notes, completion status, and teacher feedback. In a music lesson context this is low-severity personally but kills teacher trust in the platform.

**Prevention:** Every data-fetching route must scope the query to the authenticated user's relationship graph — never trust a URL parameter alone. Pattern: query `lessons` joined through `LessonAssignment` where `studentId = session.userId`. If the record doesn't exist in that scoped query, return 404 (not 403 — don't confirm the resource exists).

**Warning signs:** Any API route that does `prisma.lesson.findUnique({ where: { id: params.id } })` without also filtering by the current user's relationship. Sequential or predictable lesson IDs (use cuid/uuid, not autoincrement integers, as a secondary defense).

**Phase:** Address in Phase 1 (auth) and enforced throughout Phase 2 (lesson CRUD).

---

### Pitfall 3: Building Lesson Content Features Before Assignment and Visibility Flows Work

**What goes wrong:** Building rich lesson creation (tab uploads, YouTube embeds, goal lists) before the teacher→student assignment and student lesson view flows exist. Content features are more fun to build, so they get built first. Then the assignment model turns out to need different data shapes than the content model assumed.

**Why it happens:** Content creation is tangible and demonstrable. The "plumbing" of who can see what is invisible and feels like infrastructure work.

**Consequences:** The lesson content schema gets designed around the teacher's authoring experience, then has to be restructured when the student-facing view is built. Tab format polymorphism (text/image/file) that made sense in create mode breaks in view mode. Progress tracking fields get bolted on rather than designed in.

**Prevention:** Build the full vertical slice in order: (1) create a minimal lesson, (2) assign it to a student, (3) student views it, (4) mark as complete, (5) teacher sees engagement. Only after that slice works end-to-end should rich content features (tab uploads, multiple practice goals) be added.

**Warning signs:** You can create a lesson but have no page that shows a student their assigned lessons. The lesson list endpoint exists but only works for the creating teacher.

**Phase:** Phase 2 must complete the assignment-and-view flow before Phase 3 adds content richness.

---

### Pitfall 4: Progress Schema Inflexibility — Conflating "Viewed" with "Completed"

**What goes wrong:** Storing lesson engagement as a single boolean `completed: Boolean` on the assignment record. This cannot represent partial states (viewed but not marked done), cannot store a timestamp for when the student first viewed vs. when they marked complete, and cannot be extended for per-practice-goal completion tracking without a migration.

**Why it happens:** The requirement says "mark complete" so a boolean feels exact. Timestamps and granular progress states seem like premature optimization.

**Consequences:** Teacher sees no difference between "student opened the lesson" and "student marked it done." If per-goal completion tracking is added later, the schema must be refactored. Time-to-engagement analytics (which the teacher can use to understand student behavior) are permanently lost.

**Prevention:** From the start, model engagement with at least: `viewedAt: DateTime?`, `completedAt: DateTime?`, and a join table for per-goal completion. A null `viewedAt` means genuinely not opened. This costs almost nothing to design upfront.

```prisma
model LessonAssignment {
  id          String    @id @default(cuid())
  lessonId    String
  studentId   String
  assignedAt  DateTime  @default(now())
  viewedAt    DateTime?
  completedAt DateTime?
  lesson      Lesson    @relation(...)
  student     User      @relation(...)
}
```

**Warning signs:** The words "completed: Boolean" appear in a schema PR without a `completedAt` timestamp alongside them. Teacher dashboard shows only a count of "completed" with no date information.

**Phase:** Address in Phase 2 when LessonAssignment is first designed.

---

### Pitfall 5: Chord Timer Score Schema That Cannot Evolve

**What goes wrong:** Storing chord timer results as a flat `score: Int` with no context about *what was timed*. Over time, teachers want to see if a student improved on *specific chord transitions* (G→C vs. C→Am), not just a generic "changes per minute" number. Without the chord pair baked into the record, historical scores become ambiguous.

**Why it happens:** The MVP requirement says "count changes in 60 seconds, save scores, track improvement." Developers store only the count. The chord selection is treated as ephemeral UI state, not persisted data.

**Consequences:** A student's score history is a list of numbers with no context. Two scores from different chord pairs are indistinguishable. Adding chord-pair context later is a destructive migration (old records have no pair data and cannot be backfilled accurately).

**Prevention:** Persist the full session context with each score: `chordPair: String[]`, `durationSeconds: Int`, `count: Int`, `recordedAt: DateTime`. JSON array for `chordPair` is fine for v1; it avoids over-normalization while preserving the data.

**Warning signs:** The ChordTimerResult table has a `score` column but no column recording which chords were being practiced.

**Phase:** Address in Phase 3 (interactive tools) when the score persistence model is first designed.

---

## Moderate Pitfalls

---

### Pitfall 6: Fretboard Tool — SVG With Fixed Pixel Dimensions Breaks on Small Screens

**What goes wrong:** Fretboard.js requires explicit `width` and `height` in pixels at instantiation. A fretboard initialized at `width: 960` renders correctly on desktop but overflows its container on tablet and phone screens, causing horizontal scroll or clipped rendering.

**Why it happens:** The library's API accepts pixel values, not percentages. Developers set a comfortable desktop width and don't test on narrower viewports. The project is "browser-only in v1" but students will open lessons on phones.

**Consequences:** The fretboard tool is unusable on any device narrower than the configured width. The interactive quiz mode (click-to-reveal) has tiny hit targets on mobile even if the overflow is hidden.

**Prevention:** Read the container width via `ResizeObserver` (or a one-time measurement) before instantiating Fretboard.js, and pass that measured pixel value. Re-instantiate (or call `resize()`) on window resize. Accept that the fretboard may show fewer frets on narrow screens — this is correct behavior, not a bug. Test at 375px viewport width.

**Warning signs:** Fretboard initialized with a hardcoded `width: 960` in a component that does not listen to container size changes.

**Phase:** Address in Phase 3 (interactive tools). Build responsiveness in from the first rendering, not as a follow-up fix.

---

### Pitfall 7: Fretboard Quiz Mode — Mouse Events Only, No Touch Support

**What goes wrong:** Fretboard.js exposes `click` and `mousemove` events. Touch events (`touchstart`, `touchend`) are not in the library's documented API. The quiz mode (click a fret to identify a note) will not fire on mobile browsers unless touch-to-click synthesis works — which it does for single taps but fails for drag and multi-touch.

**Why it happens:** The library is desktop-first. Mouse event handling is documented; touch is not. Developers assume `click` fires on mobile (it does for simple taps with a 300ms delay) but don't account for the UX degradation.

**Consequences:** Quiz mode works accidentally for simple taps but feels laggy (300ms tap delay unless `touch-action: manipulation` is set on the SVG container). Any hover-reveal behavior in explore mode is completely non-functional on touch devices.

**Prevention:** Apply `touch-action: manipulation` to the SVG container element to eliminate the 300ms tap delay. Explicitly test quiz mode on a real phone. Treat hover/mousemove-based explore interactions as progressive enhancement — ensure the core quiz functionality works with tap/click alone.

**Warning signs:** Fretboard explore mode relies on `mousemove` to reveal note names. No `touch-action` CSS on the fretboard container.

**Phase:** Address in Phase 3 alongside fretboard tool implementation.

---

### Pitfall 8: YouTube URL Validation — Storing Raw User Input

**What goes wrong:** Storing whatever string the teacher pastes into the "YouTube URL" field without normalizing or validating it. Teachers paste: full URLs with tracking params (`?si=...`), short URLs (`youtu.be/...`), embed URLs (`youtube.com/embed/...`), and playlist URLs that include a video ID. Rendering an `<iframe>` from an unvalidated string is an XSS vector and breaks for non-standard formats.

**Why it happens:** The input is "just a URL field." Developers render it directly in an iframe `src` without extraction.

**Consequences:** An iframe with `src` set to an arbitrary teacher-supplied URL is a stored XSS risk if non-YouTube domains are accepted. Embed failures are silent — the iframe renders a blank area with no error shown to the student. Playlist URLs cause the wrong video (or no video) to play.

**Prevention:** On save, extract the YouTube video ID from the URL using a regex that handles all common YouTube URL formats. Store only the extracted video ID, not the full URL. Construct the embed URL server-side as `https://www.youtube.com/embed/{videoId}`. Reject anything that doesn't yield a valid 11-character video ID.

**Warning signs:** The database `Lesson` model has a `youtubeUrl: String` column that stores full user-entered URLs. The frontend renders `<iframe src={lesson.youtubeUrl}>`.

**Phase:** Address in Phase 2 (lesson creation). This is a one-time validation function, not complex work.

---

### Pitfall 9: Tab File Uploads — No File Type or Size Enforcement

**What goes wrong:** Accepting any file the teacher uploads without server-side validation of MIME type, file size, or extension. Client-side validation (`accept=".pdf,.gp5"`) is trivially bypassed. Storing files under their original filenames allows path traversal attacks and filename collisions.

**Why it happens:** File upload flows are often tested only with valid inputs. The `accept` attribute on the input field feels like sufficient validation. Developers focus on the happy path.

**Consequences:** Teachers accidentally upload multi-gigabyte Guitar Pro project folders. Filenames with `../` path components (if not sanitized) can overwrite files. Content-Type header spoofing bypasses MIME checks done only on the client.

**Prevention:** Server-side: enforce a file size limit (4MB is appropriate for tabs — GP5/GPX files are typically under 1MB, PDFs under 3MB). Validate the actual file signature (magic bytes), not just the extension or Content-Type header. Store files with a UUID-based key, never the original filename. Serve them with `Content-Disposition: attachment` and a sanitized display name.

**Warning signs:** Upload handler checks only `req.file.mimetype` (user-supplied header). Files stored as `uploads/{originalFilename}`. No maximum file size configured on the upload route.

**Phase:** Address in Phase 2 when tab upload is first implemented.

---

### Pitfall 10: Dark Theme — System Color Scheme Leaking Through

**What goes wrong:** The project mandates a dark theme throughout. Common leakage points: browser-default form controls (date pickers, select dropdowns, file inputs) that render in light mode regardless of CSS; third-party embed containers (YouTube iframe chrome) that ignore the page theme; Fretboard.js SVG elements with hardcoded light-colored fills; and `color-scheme: dark` not set on the root element, causing scrollbars and system widgets to remain light.

**Why it happens:** Custom CSS covers most of the UI but browser-native controls and embedded iframes are outside the cascade. Setting `background-color: #111` on the body does not theme system controls.

**Consequences:** A dark-background page with white-background select dropdowns and file inputs looks broken. The YouTube player chrome is always YouTube's default (which is adaptive but not controllable). Fretboard SVG nodes default to `fill: white` against a dark background — invisible.

**Prevention:** Set `color-scheme: dark` on `:root`. Use CSS custom properties for Fretboard.js dot fills and backgrounds — pass them programmatically at instantiation using the component's current computed style. Style all form controls explicitly (no relying on browser defaults). Accept that YouTube player chrome is uncontrollable — design the surrounding container to absorb the contrast.

**Warning signs:** Form `<select>` elements appear white-on-dark. File input button renders in system light theme. Fretboard dots are white-on-white (invisible) in dark mode.

**Phase:** Address in Phase 1 (base UI / design system). Dark theme must be established before building any features on top of it.

---

## Minor Pitfalls

---

### Pitfall 11: Invite Flow — Inviting a Student Who Already Has an Account

**What goes wrong:** The teacher invitation flow creates a new pending invite record and sends an email. If the student already has an account (signed up independently or was invited by a previous teacher), the invite flow attempts to create a duplicate user on redemption, or silently fails, or creates a second account with the same email.

**Prevention:** When a teacher sends an invite, check if the email already exists as a User. If it does, immediately create the TeacherStudent relationship and send a "your teacher has added you" notification rather than a signup email. If not, create a pending Invite record and trigger signup. Invite redemption must be idempotent.

**Phase:** Address in Phase 1 or early Phase 2 when invite flow is built.

---

### Pitfall 12: Lesson Assignment to "All Students" Without an Explicit Data Model

**What goes wrong:** A teacher wants to assign a lesson to all their current students. Without an explicit "group" or "broadcast" concept, developers implement this by creating N individual LessonAssignment records in a loop. Future students added to the teacher's roster do not automatically get the assignment, and the teacher cannot see "assigned to all students" as a distinct state.

**Prevention:** In v1 it's acceptable to create N individual assignments. But the UI must make clear this is "assigned to these specific students" not "assigned to all." Do not add a `broadcastToAll: Boolean` flag to the Lesson model — it couples the lesson to current roster state and breaks for future students. If group assignment is needed, build a Group model explicitly.

**Phase:** Phase 2. Accept individual assignment records for v1; do not add shortcuts that corrupt the data model.

---

### Pitfall 13: Chord Timer — Running Timer State Persisted Prematurely

**What goes wrong:** Saving chord timer score state to the database on every change-count increment, or on a timer tick. This creates a high-frequency write pattern (potentially 60+ writes per 60-second session) against the database and causes visual jitter if the save has any latency.

**Prevention:** Keep all timer state in memory (React state or a ref). Only write to the database when the session ends (timer reaches zero or user stops early). A single POST on completion is the correct pattern. Optimistic local state for the in-progress session, one server roundtrip on completion.

**Phase:** Address in Phase 3 (chord timer implementation).

---

### Pitfall 14: Multi-Teacher Student Visibility — Assuming One Teacher Per Student

**What goes wrong:** Authorization queries that find a student's teacher by taking the first result (`teacherId WHERE studentId = ? LIMIT 1`). If a student has multiple teachers (permitted by the many-to-many model), the query silently operates on only one teacher relationship — potentially the wrong one. A teacher queries their student's progress but the scoping query returns data from a different teacher's lessons.

**Prevention:** All lesson-visibility queries must be scoped to the specific `(teacherId, studentId)` pair, not just `studentId`. The teacher's own ID from the session must be an explicit filter in every cross-teacher data query.

**Phase:** Phase 2. Enforce this pattern at the data access layer from the first query.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Phase 1: Auth and roles | Flat role model collapses at many-to-many | Explicit TeacherStudent join table from day one |
| Phase 1: Dark theme baseline | System controls and SVG elements leak light theme | Set `color-scheme: dark` on `:root`; explicitly style all controls |
| Phase 2: Lesson CRUD | Building content richness before assignment flow works | Complete the full assign→view→complete vertical slice first |
| Phase 2: Lesson assignment | IDOR — student accesses unassigned lesson by guessing ID | All lesson queries scoped to relationship, return 404 not 403 |
| Phase 2: Tab file upload | No server-side file validation | File size cap + magic byte check + UUID storage key |
| Phase 2: YouTube URL | Storing raw user input in iframe src | Extract video ID server-side, store only the ID |
| Phase 2: Progress schema | `completed: Boolean` loses timing and granularity | Use `viewedAt` and `completedAt` DateTime fields |
| Phase 3: Chord timer scores | Score stored without chord context | Persist `chordPair`, `durationSeconds`, `count`, `recordedAt` together |
| Phase 3: Chord timer writes | High-frequency DB writes during active timer | Write only on session completion, keep state in memory |
| Phase 3: Fretboard SVG | Fixed pixel width overflows on phone | Measure container, pass measured width at instantiation |
| Phase 3: Fretboard touch | Mouse-only events in quiz mode | Apply `touch-action: manipulation`; test on real phone at 375px |

---

## Sources

- Prisma explicit many-to-many relation documentation (Context7 / prisma/web) — HIGH confidence
- Better Auth organization roles and permissions (Context7 / websites/better-auth) — HIGH confidence
- Fretboard.js event API and SVG configuration (Context7 / moonwave99/fretboard.js) — HIGH confidence; confirmed fixed-pixel dimensions, mouse-only events
- OWASP File Upload Cheat Sheet (WebFetch) — HIGH confidence
- OWASP IDOR prevention (WebFetch) — HIGH confidence
- YouTube IFrame Player API documentation (WebFetch / developers.google.com) — HIGH confidence
- Nielsen Norman Group on mobile-first CSS pitfalls (WebFetch / nngroup.com) — MEDIUM confidence
- Twelve-Factor App methodology (WebFetch / 12factor.net) — MEDIUM confidence (general SaaS patterns)
