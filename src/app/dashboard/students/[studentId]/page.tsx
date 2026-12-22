import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, and, desc } from "drizzle-orm";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { teacherStudent, user, assignment, lesson, lessonCompletion, chordTimerScore } from "@/lib/db/schema";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ScoreHistoryTable } from "@/components/roster/score-history-table";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    redirect("/login");
  }

  // IDOR protection (T-03-11): verify teacher has this student in their roster
  const rosterRows = await db
    .select({ id: teacherStudent.id })
    .from(teacherStudent)
    .where(
      and(
        eq(teacherStudent.teacherId, session.user.id),
        eq(teacherStudent.studentId, studentId)
      )
    )
    .limit(1);

  if (rosterRows.length === 0) {
    redirect("/dashboard/students");
  }

  // Fetch student info
  const studentRows = await db
    .select({ name: user.name, email: user.email, image: user.image })
    .from(user)
    .where(eq(user.id, studentId))
    .limit(1);

  if (studentRows.length === 0) {
    redirect("/dashboard/students");
  }

  const student = studentRows[0];

  // Fetch assigned lessons with completion status (T-04-02: scoped to this teacher's assignments for this student)
  const assignedLessons = await db
    .select({
      id: assignment.id,
      createdAt: assignment.createdAt,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      completedAt: lessonCompletion.completedAt,
    })
    .from(assignment)
    .innerJoin(lesson, eq(assignment.lessonId, lesson.id))
    .leftJoin(lessonCompletion, eq(lessonCompletion.assignmentId, assignment.id))
    .where(
      and(
        eq(assignment.teacherId, session.user.id),
        eq(assignment.studentId, studentId)
      )
    )
    .orderBy(desc(assignment.createdAt));

  // Fetch student's chord timer scores (T-05-08: IDOR safe — rosterRows check above ensures teacher owns this student)
  const studentScores = await db
    .select()
    .from(chordTimerScore)
    .where(eq(chordTimerScore.userId, studentId))
    .orderBy(desc(chordTimerScore.recordedAt));

  return (
    <div>
      {/* Back link */}
      <Link
        href="/dashboard/students"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Students
      </Link>

      {/* Student header */}
      <div className="flex items-center gap-4">
        <Avatar className="h-12 w-12">
          {student.image && (
            <AvatarImage src={student.image} alt={student.name} />
          )}
          <AvatarFallback>{student.name.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-semibold">{student.name}</h1>
          <p className="text-sm text-muted-foreground">{student.email}</p>
        </div>
      </div>

      <Separator className="my-6" />

      {/* Assigned Lessons section */}
      <h2 className="text-base font-semibold mb-4">Assigned Lessons</h2>
      {assignedLessons.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          heading="No lessons assigned yet."
          body="Assign a lesson to this student from the Assignments page."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th scope="col" className="px-4 py-3 text-left font-semibold text-muted-foreground">
                  Lesson
                </th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-muted-foreground">
                  Assigned
                </th>
                <th scope="col" className="px-4 py-3 text-left font-semibold text-muted-foreground">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {assignedLessons.map((row) => (
                <tr key={row.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-foreground">
                    <Link
                      href={`/dashboard/lessons/${row.lessonId}`}
                      className="text-foreground hover:underline"
                    >
                      {row.lessonTitle}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {row.completedAt ? (
                      <Badge className="bg-emerald-400/10 text-emerald-400 border-0">
                        Completed {formatDate(row.completedAt)}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">In progress</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Separator className="my-6" />

      {/* Score history section */}
      <h2 className="text-base font-semibold mb-4">Chord Timer Score History</h2>
      <ScoreHistoryTable scores={studentScores} />
    </div>
  );
}
