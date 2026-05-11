import { pgTable, text, boolean, timestamp, index, integer, uniqueIndex } from "drizzle-orm/pg-core";

// ── Better Auth core tables ──────────────────────────────────────────────────

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  // Phase 1 custom field: "teacher" | "student" | null (null = OAuth user mid-onboarding)
  role: text("role"),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

// ── Custom application tables ────────────────────────────────────────────────

// TeacherStudent join table — empty in Phase 1, populated in Phase 3 (roster management)
// Created now to avoid a migration mid-project. Contains the teacher-student relationship.
export const teacherStudent = pgTable("teacher_student", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  studentId: text("student_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("ts_teacher_idx").on(table.teacherId),
  index("ts_student_idx").on(table.studentId),
]);

// ── Phase 2 lesson content tables ────────────────────────────────────────────

// Lessons created by teachers
export const lesson = pgTable("lesson", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => [
  index("lesson_teacher_idx").on(table.teacherId),
]);

// Sections within a lesson — order column is fixed at creation time (D-05)
// type: 'notes' | 'youtube' | 'tab' | 'goals'
export const lessonSection = pgTable("lesson_section", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => lesson.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  order: integer("order").notNull(),        // sequential ascending, fixed at creation
  content: text("content"),                 // notes text, youtube videoId, ASCII tab, goals text
  fileUrl: text("file_url"),                // UploadThing ufsUrl for Guitar Pro files
  fileName: text("file_name"),              // original filename for display
  fileSize: integer("file_size"),           // bytes for display
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("lesson_section_lesson_idx").on(table.lessonId),
]);

// Lesson assignments — teacher assigns a lesson to a student
export const assignment = pgTable("assignment", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .references(() => lesson.id, { onDelete: "cascade" }),
  studentId: text("student_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("assignment_student_idx").on(table.studentId),
  index("assignment_teacher_idx").on(table.teacherId),
  index("assignment_lesson_idx").on(table.lessonId),
  uniqueIndex("assignment_lesson_student_unique_idx").on(table.lessonId, table.studentId),
]);

// Lesson completion records — unique per (assignmentId, studentId) to prevent duplicates (Pitfall 5)
export const lessonCompletion = pgTable("lesson_completion", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id")
    .notNull()
    .references(() => assignment.id, { onDelete: "cascade" }),
  studentId: text("student_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
}, (table) => [
  index("lesson_completion_student_idx").on(table.studentId),
  index("lesson_completion_assignment_idx").on(table.assignmentId),
  uniqueIndex("lesson_completion_unique_idx").on(table.assignmentId, table.studentId),
]);

// Chord timer score history — stub for Phase 5 (empty in Phase 2)
// chordPair stores chord sequence e.g. "Am-G" or "C-G-Am-F"
export const chordTimerScore = pgTable("chord_timer_score", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  chordPair: text("chord_pair").notNull(),
  count: integer("count").notNull(),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
}, (table) => [
  index("chord_timer_score_user_idx").on(table.userId),
]);
