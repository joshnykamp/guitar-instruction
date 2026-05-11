# Architecture Patterns

**Domain:** Multi-tenant teacher/student SaaS (guitar instruction platform)
**Researched:** 2026-05-10
**Confidence:** HIGH

---

## Recommended Architecture

This platform fits the **shared-database, shared-schema, row-scoped multi-tenancy** model. Each teacher is effectively a "tenant" whose data (students, lessons, assignments) is isolated by a `teacherId` foreign key on every owned resource. No per-tenant schema or database branching is needed at this scale.

```
Browser
  └── Next.js App (App Router)
        ├── proxy.ts (auth guard, role redirect)
        ├── /app/(auth)        ← login, signup, accept-invite
        ├── /app/(teacher)     ← teacher dashboard, lesson editor, roster
        ├── /app/(student)     ← student lesson view, progress
        └── /app/(shared)      ← chord timer, fretboard tool
              │
              ▼
        Server Actions / Route Handlers
              │
              ▼
        Prisma ORM ── PostgreSQL (Neon/Supabase)
              │
              ▼
        Better Auth (session + org/role plugin)
```

---

## Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| Auth layer | Session management, role enforcement, invite flow | All components (session context) |
| Teacher dashboard | Roster CRUD, lesson CRUD, assignment management | Lesson content, student management |
| Student portal | View assigned lessons, mark complete, track history | Lesson content, progress tracking |
| Lesson content system | Rich lesson model (notes, video, tabs, goals), versioning | Teacher dashboard, student portal |
| Assignment system | Linking lessons to students/groups, due dates | Lesson content, student management, progress |
| Progress tracking | Per-student lesson view/completion events | Assignment system, teacher dashboard |
| Chord Change Timer | Pick chords, count changes, save score time series | Progress tracking (score persistence) |
| Fretboard Tool | Stateless explore/quiz UI | None (no persistence needed) |
| Proxy (middleware) | Route-level auth check, role-based redirect | Auth layer (session cookie) |

---

## Data Model Sketches

### Core Entities

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  role          Role     @default(STUDENT)
  passwordHash  String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  // Teacher side
  studentsAsTeacher TeacherStudent[] @relation("teacher")
  lessons           Lesson[]
  invitesSent       StudentInvite[]

  // Student side
  teachersAsStudent TeacherStudent[] @relation("student")
  assignments       Assignment[]
  lessonProgress    LessonProgress[]
  chordTimerScores  ChordTimerScore[]
}

enum Role {
  TEACHER
  STUDENT
}

// Explicit many-to-many: a student can have multiple teachers over time
model TeacherStudent {
  id        String   @id @default(cuid())
  teacher   User     @relation("teacher", fields: [teacherId], references: [id])
  teacherId String
  student   User     @relation("student", fields: [studentId], references: [id])
  studentId String
  createdAt DateTime @default(now())
  active    Boolean  @default(true)

  @@unique([teacherId, studentId])
}

model Lesson {
  id          String   @id @default(cuid())
  teacher     User     @relation(fields: [teacherId], references: [id])
  teacherId   String   // tenant scoping key
  title       String
  notes       String?  // Markdown / rich text
  videoUrl    String?  // YouTube embed URL
  tabContent  String?  // text-based tab notation
  tabImageUrl String?  // uploaded image URL
  tabFileUrl  String?  // downloadable file URL
  practiceGoals String? // Markdown list of goals
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  assignments Assignment[]
}

model Assignment {
  id          String           @id @default(cuid())
  lesson      Lesson           @relation(fields: [lessonId], references: [id])
  lessonId    String
  student     User             @relation(fields: [studentId], references: [id])
  studentId   String
  assignedBy  String           // teacherId — denormalized for audit
  dueDate     DateTime?
  createdAt   DateTime         @default(now())

  progress    LessonProgress?

  @@unique([lessonId, studentId])
}

model LessonProgress {
  id           String     @id @default(cuid())
  assignment   Assignment @relation(fields: [assignmentId], references: [id])
  assignmentId String     @unique
  student      User       @relation(fields: [studentId], references: [id])
  studentId    String
  firstViewedAt DateTime?
  completedAt   DateTime?
  viewCount     Int        @default(0)
  updatedAt     DateTime   @updatedAt
}

model StudentInvite {
  id          String       @id @default(cuid())
  teacher     User         @relation(fields: [teacherId], references: [id])
  teacherId   String
  email       String
  token       String       @unique @default(cuid())
  status      InviteStatus @default(PENDING)
  expiresAt   DateTime
  createdAt   DateTime     @default(now())
}

enum InviteStatus {
  PENDING
  ACCEPTED
  EXPIRED
  REVOKED
}

model ChordTimerScore {
  id        String   @id @default(cuid())
  user      User     @relation(fields: [userId], references: [id])
  userId    String
  chordA    String
  chordB    String
  score     Int      // changes-per-minute
  duration  Int      @default(60) // seconds
  recordedAt DateTime @default(now())
}
```

### Key Relationship Summary

```
User (TEACHER) ──< TeacherStudent >── User (STUDENT)
User (TEACHER) ──< Lesson
Lesson ──< Assignment >── User (STUDENT)
Assignment ──1── LessonProgress
User ──< ChordTimerScore
User ──< StudentInvite (sent by teacher)
```

---

## Multi-Tenancy Approach

**Strategy: Row-level tenant scoping via `teacherId`**

This platform does not need schema-per-tenant or database-per-tenant isolation. The correct approach is:

1. Every `Lesson`, `Assignment`, and `TeacherStudent` row carries a `teacherId` foreign key.
2. All server-side queries include `WHERE teacherId = session.user.id` before returning data.
3. The session (Better Auth) carries `userId` and `role`. Server Actions verify both on every write.
4. No lesson, student, or assignment is reachable unless the requesting teacher owns it.

**Why not schema-per-tenant:** Overkill for a SaaS with O(100s) of teachers sharing one Postgres instance. The operational overhead (migrations across N schemas) is prohibitive with no benefit at this scale.

**Why not Supabase RLS as primary guard:** RLS is an excellent defense-in-depth layer but should not be the sole enforcement point when using an ORM. Application-level scoping via Prisma `where` clauses is the primary guard; RLS is optional belt-and-suspenders.

---

## Data Flow: How Teacher Content Reaches Students

```
Teacher creates Lesson
  └── POST /api/lessons  (Server Action, auth.userId = teacherId)
       └── Prisma: lessons.create({ teacherId, ...content })

Teacher assigns Lesson to Student
  └── POST /api/assignments
       └── Verify: lesson.teacherId === session.user.id
       └── Prisma: assignments.create({ lessonId, studentId, assignedBy })
       └── Prisma: lessonProgress.create({ assignmentId, studentId })

Student views assigned Lesson
  └── GET /dashboard/lessons/[assignmentId]
       └── Verify: assignment.studentId === session.user.id
       └── Prisma: fetch lesson via assignment join
       └── Increment: lessonProgress.viewCount++, set firstViewedAt if null

Student marks Lesson complete
  └── POST /api/assignments/[id]/complete
       └── Verify: assignment.studentId === session.user.id
       └── Prisma: lessonProgress.update({ completedAt: now() })

Teacher views student progress
  └── GET /dashboard/students/[studentId]/progress
       └── Verify: teacherStudent.teacherId === session.user.id
       └── Prisma: assignments with progress, filtered by teacherId
```

---

## Patterns to Follow

### Pattern 1: Server Action Authorization Guard

Every mutating server action must verify ownership before touching the database.

```typescript
// Reusable helper
async function requireTeacher(session: Session | null) {
  if (!session?.user || session.user.role !== "TEACHER") {
    throw new Error("Unauthorized");
  }
  return session.user;
}

// Verify resource ownership before update
async function requireLessonOwner(lessonId: string, teacherId: string) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson || lesson.teacherId !== teacherId) {
    throw new Error("Forbidden");
  }
  return lesson;
}
```

### Pattern 2: Role-Based Route Layout

Use Next.js route groups to separate teacher and student surfaces. Proxy (formerly middleware) enforces auth at the edge; individual server components enforce role.

```
/app
  /(auth)         -- public: login, signup, accept-invite
  /(teacher)      -- role: TEACHER required
    /dashboard
    /lessons
    /students
  /(student)      -- role: STUDENT required
    /dashboard
    /lessons/[id]
  /(shared)       -- any authenticated user
    /resources
    /chord-timer
    /fretboard
```

### Pattern 3: Invitation Flow

Self-registration + teacher invite are both supported. The connection logic:

```
Option A (Invite):
  Teacher invites email → StudentInvite row created → email sent
  Student registers/logs in → accepts invite → TeacherStudent row created

Option B (Self-register):
  Student registers → searches for teacher by code/email
  → Teacher approves → TeacherStudent row created
```

Better Auth's organization plugin can model this as teacher = org owner, students = org members. Alternatively, a custom invite table (shown above) avoids org plugin complexity for a two-role system.

Recommendation: Use the custom invite table. The org plugin is designed for multi-org SaaS where users switch between organizations. Here, a student belonging to multiple teachers simultaneously is the use case — the join table with `active` flag handles this cleanly without Better Auth org overhead.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Trusting Client-Supplied `teacherId`

**What:** Accepting `teacherId` from request body/params instead of deriving from session.
**Why bad:** Any authenticated user can impersonate a teacher by supplying a different ID.
**Instead:** Always derive `teacherId` from `session.user.id` server-side.

### Anti-Pattern 2: Fetching All Lessons Then Filtering in Code

**What:** `prisma.lesson.findMany()` then `.filter(l => l.teacherId === id)` in application code.
**Why bad:** Pulls every tenant's data into memory; leaks via bugs.
**Instead:** Always include `where: { teacherId: session.user.id }` in every Prisma query.

### Anti-Pattern 3: Proxy (Middleware) as Only Auth Layer

**What:** Relying solely on the proxy route guard for authorization.
**Why bad:** Proxy runs before rendering but Server Actions and Route Handlers bypass route-level guards.
**Instead:** Proxy handles redirects; Server Actions re-verify session and role on every request.

### Anti-Pattern 4: Storing YouTube Video Blob Data

**What:** Fetching and storing YouTube video content server-side.
**Why bad:** ToS violation, storage costs, unnecessary complexity.
**Instead:** Store the YouTube URL only; embed via `<iframe>` or `youtube-nocookie.com`.

### Anti-Pattern 5: Fretboard Tool with Server State

**What:** Saving fretboard quiz attempts or explore history to the database.
**Why bad:** Adds schema complexity for no stated requirement; fretboard is explicitly stateless.
**Instead:** Keep fretboard entirely client-side; only chord timer scores need persistence.

---

## Suggested Build Order

Each phase must be independently shippable (deployable with no broken state).

| Phase | What to Build | Why This Order |
|-------|--------------|---------------|
| 1. Auth + Skeleton | User model, Better Auth setup, role enum, proxy route guard, login/signup pages, dark theme globals | Nothing else works without auth; establishes the role model everything depends on |
| 2. Teacher Core | Teacher dashboard shell, lesson CRUD (no assignment yet), lesson editor UI (notes + video + tab + goals) | Teachers need to author content before students can consume it |
| 3. Student Onboarding | Invite flow, TeacherStudent join table, student accepts invite, student can see their teacher | Creates the teacher-student link that assignments require |
| 4. Assignment + Progress | Assign lesson to student, student lesson view, mark complete, LessonProgress tracking, teacher views student progress | First full content delivery loop — validates core value prop |
| 5. Chord Timer | Timer UI, chord selection, 60-second countdown, ChordTimerScore persistence, score history chart | Self-contained interactive tool; no dependencies on phases 2-4 |
| 6. Fretboard Tool | Explore mode (click to reveal), quiz mode (fill from memory), feedback UI | Stateless; can be built any time after auth; no DB work needed |
| 7. Polish + Self-Registration | Student self-registration with teacher connect, group assignment, UI/UX hardening | Reduces onboarding friction; group assignment is a nice-to-have multiplier |

---

## Scalability Considerations

| Concern | Now (< 1K users) | Later (10K+ users) |
|---------|-----------------|---------------------|
| Database | Single Postgres, Prisma connection pool | Add PgBouncer; consider read replicas for progress queries |
| Session | JWT in cookie (Better Auth default) | No change needed; stateless |
| File storage (tab files/images) | Vercel Blob or Cloudinary free tier | Switch to S3 + CloudFront |
| Progress queries | Simple join queries | Add indexes on `(studentId, assignmentId)`, `(teacherId, lessonId)` |
| Chord timer scores | Simple append + aggregate | Add `(userId, recordedAt)` index; aggregate in query layer |

---

## Sources

- Better Auth organization plugin docs (Context7, /better-auth/better-auth): HIGH confidence
- Next.js App Router proxy/middleware docs (nextjs.org official): HIGH confidence — note: Next.js 16 renames `middleware.ts` to `proxy.ts`; file convention changed
- Prisma multi-tenant client docs (Context7 + prisma.io): HIGH confidence
- Supabase RLS docs (supabase.com official): HIGH confidence
- Multi-tenancy strategy (shared-schema row-scoping): MEDIUM confidence — widely used pattern, no single authoritative reference; derived from Prisma blog + Neon guides (returned 404/redirect)
