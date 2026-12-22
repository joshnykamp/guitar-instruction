"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { user, teacherStudent, assignment, lesson } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { assignmentSchema, addStudentByEmailSchema } from "@/lib/validations/lesson";

export async function assignLessonAction(
  data: unknown
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  const parsed = assignmentSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { error: firstError?.message ?? "Invalid form data" };
  }

  const { lessonId, studentId } = parsed.data;

  // Verify the lesson belongs to this teacher (T-02-08)
  const [lessonRow] = await db
    .select()
    .from(lesson)
    .where(and(eq(lesson.id, lessonId), eq(lesson.teacherId, session.user.id)))
    .limit(1);

  if (!lessonRow) {
    return { error: "Lesson not found" };
  }

  // Verify the student is in teacher's roster (T-02-08)
  const [rosterRow] = await db
    .select()
    .from(teacherStudent)
    .where(
      and(
        eq(teacherStudent.teacherId, session.user.id),
        eq(teacherStudent.studentId, studentId)
      )
    )
    .limit(1);

  if (!rosterRow) {
    return { error: "Student not in your roster" };
  }

  await db.insert(assignment).values({
    id: crypto.randomUUID(),
    lessonId,
    studentId,
    teacherId: session.user.id,
  }).onConflictDoNothing();

  revalidatePath("/dashboard/assignments");
  return { success: true };
}

export async function addStudentByEmailAction(
  email: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  const parsed = addStudentByEmailSchema.safeParse({ email });
  if (!parsed.success) {
    return { error: "Invalid email address." };
  }

  // Look up user by email (T-02-09: same generic error for both not-found and non-student)
  const [foundUser] = await db
    .select()
    .from(user)
    .where(eq(user.email, parsed.data.email))
    .limit(1);

  // T-02-09: Do not reveal whether user exists with a different role
  if (!foundUser || foundUser.role !== "student") {
    return { error: "No account found with that email address." };
  }

  // Check for existing teacherStudent relationship
  const [existing] = await db
    .select()
    .from(teacherStudent)
    .where(
      and(
        eq(teacherStudent.teacherId, session.user.id),
        eq(teacherStudent.studentId, foundUser.id)
      )
    )
    .limit(1);

  if (existing) {
    return { error: "This student is already in your roster." };
  }

  await db.insert(teacherStudent).values({
    id: crypto.randomUUID(),
    teacherId: session.user.id,
    studentId: foundUser.id,
  });

  revalidatePath("/dashboard/assignments");
  return { success: true };
}
