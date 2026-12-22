import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { BookOpen, Music, Users } from "lucide-react";
import Link from "next/link";
import { eq, desc } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import {
  lesson,
  lessonSection,
  assignment,
  lessonCompletion,
  chordTimerScore,
  user,
  teacherStudent,
} from "@/lib/db/schema";
import { EmptyState } from "@/components/dashboard/empty-state";
import { StudentLessonCard } from "@/components/lessons/student-lesson-card";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  const role = await getEffectiveRole(session.user);
  const fullName = session.user.name ?? "there";
  const firstName = fullName.split(" ")[0];
  const timeOfDay = getTimeGreeting();

  if (role === "teacher") {
    // Teacher view: roster count + recent lessons
    const rosterRows = await db
      .select()
      .from(teacherStudent)
      .where(eq(teacherStudent.teacherId, session.user.id));

    const recentLessons = await db
      .select()
      .from(lesson)
      .where(eq(lesson.teacherId, session.user.id))
      .orderBy(desc(lesson.createdAt))
      .limit(5);

    const studentCount = rosterRows.length;

    return (
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Good {timeOfDay}, {firstName}
        </h1>

        <section className="mt-8">
          <h2 className="text-xl font-semibold text-foreground">
            Your Students
          </h2>
          <div className="mt-4">
            {studentCount === 0 ? (
              <EmptyState
                icon={Users}
                heading="No students yet"
                body="Your roster will appear here once students connect with you."
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {studentCount} {studentCount === 1 ? "student" : "students"} in your roster.{" "}
                <Link
                  href="/dashboard/assignments"
                  className="underline text-foreground"
                >
                  View assignments
                </Link>
              </p>
            )}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold text-foreground">
            Your Lessons
          </h2>
          <div className="mt-4">
            {recentLessons.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                heading="No lessons yet"
                body="Create your first lesson to get started."
              />
            ) : (
              <div className="flex flex-col gap-2">
                {recentLessons.map((l) => (
                  <div key={l.id}>
                    <Link
                      href={`/dashboard/lessons/${l.id}`}
                      className="text-sm text-foreground hover:underline"
                    >
                      {l.title}
                    </Link>
                  </div>
                ))}
                <div className="mt-2">
                  <Link
                    href="/dashboard/lessons"
                    className="text-sm text-muted-foreground underline"
                  >
                    View all lessons
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  // Student view: assigned lessons + chord timer scores
  const assignmentRows = await db
    .select({
      assignmentId: assignment.id,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      teacherName: user.name,
      assignedAt: assignment.createdAt,
      completedAt: lessonCompletion.completedAt,
    })
    .from(assignment)
    .innerJoin(lesson, eq(assignment.lessonId, lesson.id))
    .leftJoin(user, eq(lesson.teacherId, user.id))
    .leftJoin(
      lessonCompletion,
      eq(lessonCompletion.assignmentId, assignment.id)
    )
    .where(eq(assignment.studentId, session.user.id))
    .orderBy(desc(assignment.createdAt));

  // Fetch section types for each lesson
  const lessonIds = [...new Set(assignmentRows.map((a) => a.lessonId))];
  const sectionTypesByLesson: Record<string, string[]> = {};
  await Promise.all(
    lessonIds.map(async (lid) => {
      const sections = await db
        .select({ type: lessonSection.type })
        .from(lessonSection)
        .where(eq(lessonSection.lessonId, lid));
      sectionTypesByLesson[lid] = [
        ...new Set(sections.map((s) => s.type)),
      ];
    })
  );

  // Chord timer scores (STUD-04: empty state in Phase 2)
  const chordScores = await db
    .select()
    .from(chordTimerScore)
    .where(eq(chordTimerScore.userId, session.user.id))
    .orderBy(desc(chordTimerScore.recordedAt));

  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">
        Good {timeOfDay}, {firstName}
      </h1>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-foreground">
          Assigned Lessons
        </h2>
        <div className="mt-4">
          {assignmentRows.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              heading="No lessons assigned yet"
              body="Lessons your teacher assigns will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {assignmentRows.map((a) => (
                <StudentLessonCard
                  key={a.assignmentId}
                  lessonId={a.lessonId}
                  lessonTitle={a.lessonTitle}
                  teacherName={a.teacherName ?? "Your teacher"}
                  assignedAt={a.assignedAt.toISOString()}
                  assignmentId={a.assignmentId}
                  isCompleted={!!a.completedAt}
                  completedAt={a.completedAt?.toISOString() ?? null}
                  sectionTypes={sectionTypesByLesson[a.lessonId] ?? []}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-foreground">
          Practice Tools
        </h2>
        <div className="mt-4">
          <h3 className="text-base font-medium text-foreground mb-3">
            Chord timer scores
          </h3>
          {chordScores.length === 0 ? (
            <EmptyState
              icon={Music}
              heading="No scores yet"
              body="Your chord timer scores will appear here once you start practicing."
            />
          ) : (
            <div className="flex flex-col gap-2">
              {chordScores.map((score) => (
                <div
                  key={score.id}
                  className="flex items-center justify-between rounded-md border border-border p-3"
                >
                  <span className="text-sm font-medium text-foreground">
                    {score.chordPair}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {score.count} changes
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
