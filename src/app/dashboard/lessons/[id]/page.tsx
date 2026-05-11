import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { eq, asc, and } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  lesson,
  lessonSection,
  assignment,
  lessonCompletion,
  user,
} from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LessonSectionCard } from "@/components/lessons/lesson-section-card";

const SECTION_TYPE_LABELS: Record<string, string> = {
  notes: "Notes",
  youtube: "Video",
  tab: "Tab",
  goals: "Goals",
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;

  // Fetch the lesson
  const lessonRows = await db
    .select()
    .from(lesson)
    .where(eq(lesson.id, id))
    .limit(1);

  const lessonData = lessonRows[0];
  if (!lessonData) {
    notFound();
  }

  const role = session.user.role as string;
  const isTeacher = lessonData.teacherId === session.user.id || role === "teacher";
  const isStudent = role === "student";

  // Students: check they have an assignment for this lesson
  if (isStudent && !isTeacher) {
    const assignmentRows = await db
      .select()
      .from(assignment)
      .where(
        and(
          eq(assignment.lessonId, id),
          eq(assignment.studentId, session.user.id)
        )
      )
      .limit(1);

    if (!assignmentRows[0]) {
      redirect("/dashboard");
    }

    // Student view — basic placeholder (full tabbed view in Plan 04)
    const sections = await db
      .select()
      .from(lessonSection)
      .where(eq(lessonSection.lessonId, id))
      .orderBy(asc(lessonSection.order));

    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold text-foreground">
          {lessonData.title}
        </h1>
        <div className="mt-8 flex flex-col gap-4">
          {sections.map((s) => (
            <LessonSectionCard
              key={s.id}
              type={s.type as "notes" | "youtube" | "tab" | "goals"}
              content={s.content}
              fileUrl={s.fileUrl}
              fileName={s.fileName}
              fileSize={s.fileSize}
              order={s.order}
              lessonTitle={lessonData.title}
            />
          ))}
        </div>
      </div>
    );
  }

  // Teacher must own this lesson
  if (!isTeacher || lessonData.teacherId !== session.user.id) {
    redirect("/dashboard");
  }

  // Fetch sections in order
  const sections = await db
    .select()
    .from(lessonSection)
    .where(eq(lessonSection.lessonId, id))
    .orderBy(asc(lessonSection.order));

  // Fetch assignments for this lesson with student info and completion status
  const assignmentRows = await db
    .select({
      assignmentId: assignment.id,
      studentId: assignment.studentId,
      studentName: user.name,
      assignedAt: assignment.createdAt,
      completedAt: lessonCompletion.completedAt,
    })
    .from(assignment)
    .leftJoin(user, eq(assignment.studentId, user.id))
    .leftJoin(
      lessonCompletion,
      eq(lessonCompletion.assignmentId, assignment.id)
    )
    .where(eq(assignment.lessonId, id));

  const sectionCount = sections.length;
  const uniqueTypes = Array.from(new Set(sections.map((s) => s.type)));

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <h1 className="text-2xl font-semibold text-foreground">
        {lessonData.title}
      </h1>

      {/* Metadata row */}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>
          {sectionCount} {sectionCount === 1 ? "section" : "sections"}
        </span>
        {uniqueTypes.map((type) => (
          <Badge key={type} variant="secondary">
            {SECTION_TYPE_LABELS[type] ?? type}
          </Badge>
        ))}
      </div>

      {/* Action row */}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild>
          <Link href={`/dashboard/assignments?lesson=${id}`}>
            Assign to student
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/dashboard/lessons/${id}/edit`}>Edit lesson</Link>
        </Button>
        <Button
          variant="ghost"
          className="text-destructive hover:bg-destructive/10"
          disabled
        >
          Delete lesson
        </Button>
      </div>

      {/* Sections */}
      <div className="mt-8 flex flex-col gap-4">
        {sections.map((s) => (
          <LessonSectionCard
            key={s.id}
            type={s.type as "notes" | "youtube" | "tab" | "goals"}
            content={s.content}
            fileUrl={s.fileUrl}
            fileName={s.fileName}
            fileSize={s.fileSize}
            order={s.order}
            lessonTitle={lessonData.title}
          />
        ))}
      </div>

      {/* Assignments */}
      <div className="mt-10">
        <h2 className="text-xl font-semibold text-foreground">Assignments</h2>
        <div className="mt-4">
          {assignmentRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This lesson hasn&apos;t been assigned yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {assignmentRows.map((a) => (
                <div
                  key={a.assignmentId}
                  className="flex items-center justify-between rounded-md border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {a.studentName ?? "Unknown student"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Assigned {formatDate(a.assignedAt)}
                    </p>
                  </div>
                  {a.completedAt ? (
                    <Badge className="bg-emerald-400/10 text-emerald-400 border-0">
                      Completed {formatDate(a.completedAt)}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">In progress</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
