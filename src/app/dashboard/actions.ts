"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { assignment, lessonCompletion } from "@/lib/db/schema";
import { markCompleteSchema } from "@/lib/validations/lesson";

export async function markCompleteAction(
  assignmentId: string
): Promise<{ error: string } | { success: true; completedAt: string }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { error: "Not authenticated." };
  }

  if (session.user.role !== "student") {
    return { error: "Only students can mark lessons complete." };
  }

  const parsed = markCompleteSchema.safeParse({ assignmentId });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid assignment ID." };
  }

  // Verify the assignment belongs to this student (T-02-12: elevation of privilege mitigation)
  const assignmentRows = await db
    .select()
    .from(assignment)
    .where(
      and(
        eq(assignment.id, parsed.data.assignmentId),
        eq(assignment.studentId, session.user.id)
      )
    )
    .limit(1);

  if (!assignmentRows[0]) {
    return { error: "Assignment not found." };
  }

  // Insert completion record — onConflictDoNothing prevents duplicate completions (T-02-14, Pitfall 5)
  await db
    .insert(lessonCompletion)
    .values({
      id: crypto.randomUUID(),
      assignmentId: parsed.data.assignmentId,
      studentId: session.user.id,
    })
    .onConflictDoNothing();

  // Read back the actual completedAt from the DB row so we return the real timestamp,
  // not a server-side wall-clock value (which would be wrong on a conflict-do-nothing) (WR-05)
  const [completionRow] = await db
    .select()
    .from(lessonCompletion)
    .where(eq(lessonCompletion.assignmentId, parsed.data.assignmentId))
    .limit(1);

  revalidatePath("/dashboard");

  return { success: true, completedAt: completionRow!.completedAt.toISOString() };
}
