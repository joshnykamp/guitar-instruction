import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { ClipboardList } from "lucide-react";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import {
  lesson,
  teacherStudent,
  assignment,
  lessonCompletion,
  user,
} from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/empty-state";
import { AssignmentsPageClient } from "@/components/lessons/assignments-page-client";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    redirect("/login");
  }

  // Read ?lesson= query param for pre-populating the form (D-08)
  const { lesson: lessonParam } = await searchParams;
  const defaultLessonId = lessonParam ?? undefined;

  // Fetch teacher's lessons for the form
  const lessons = await db
    .select({ id: lesson.id, title: lesson.title })
    .from(lesson)
    .where(eq(lesson.teacherId, session.user.id))
    .orderBy(desc(lesson.createdAt));

  // Fetch teacher's roster students (join teacherStudent with user)
  const rosterRows = await db
    .select({ id: user.id, name: user.name })
    .from(teacherStudent)
    .innerJoin(user, eq(teacherStudent.studentId, user.id))
    .where(eq(teacherStudent.teacherId, session.user.id));

  // Fetch assignment history joined with lesson title, student name, and completion status
  const assignmentHistory = await db
    .select({
      id: assignment.id,
      createdAt: assignment.createdAt,
      lessonTitle: lesson.title,
      studentName: user.name,
      completedAt: lessonCompletion.completedAt,
    })
    .from(assignment)
    .innerJoin(lesson, eq(assignment.lessonId, lesson.id))
    .innerJoin(user, eq(assignment.studentId, user.id))
    .leftJoin(lessonCompletion, eq(lessonCompletion.assignmentId, assignment.id))
    .where(eq(assignment.teacherId, session.user.id))
    .orderBy(desc(assignment.createdAt));

  return (
    <div>
      {/* Page header with toggle — handled by client component for show/hide */}
      <AssignmentsPageClient
        lessons={lessons}
        students={rosterRows}
        defaultLessonId={defaultLessonId}
      />

      {/* Assignment history */}
      <div className="mt-8">
        {assignmentHistory.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            heading="No assignments yet"
            body="Assign a lesson to a student to see it here."
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Lesson
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Assigned
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Completion
                  </th>
                </tr>
              </thead>
              <tbody>
                {assignmentHistory.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-4 py-3 text-foreground">
                      {row.lessonTitle}
                    </td>
                    <td className="px-4 py-3 text-foreground">
                      {row.studentName}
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
                        <Badge variant="secondary">Pending</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
