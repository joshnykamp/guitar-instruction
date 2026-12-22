"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { isEnabled } from "@/lib/flags";
import {
  lesson,
  lessonSection,
  assignment,
  conversationMessage,
} from "@/lib/db/schema";
import { createLessonSchema } from "@/lib/validations/lesson";
import { askQuestionSchema } from "@/lib/validations/conversation";
import { getThreadAccess } from "@/lib/conversation";

export async function createLessonAction(
  data: unknown
): Promise<{ error: string } | { success: true; id: string }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  const parsed = createLessonSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { error: firstError?.message ?? "Invalid form data" };
  }

  const { title, sections } = parsed.data;
  const lessonId = crypto.randomUUID();

  await db.insert(lesson).values({
    id: lessonId,
    teacherId: session.user.id,
    title,
  });

  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    await db.insert(lessonSection).values({
      id: crypto.randomUUID(),
      lessonId,
      type: s.type,
      order: i,
      content: s.type !== "tab" ? s.content : (s.content ?? null),
      fileUrl: s.type === "tab" ? (s.fileUrl ?? null) : null,
      fileName: s.type === "tab" ? (s.fileName ?? null) : null,
      fileSize: s.type === "tab" ? (s.fileSize ?? null) : null,
      imageUrl: s.type === "tab" ? (s.imageUrl ?? null) : null,
    });
  }

  revalidatePath("/dashboard/lessons");
  return { success: true, id: lessonId };
}

export async function updateLessonAction(
  lessonId: string,
  data: unknown
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  const parsed = createLessonSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { error: firstError?.message ?? "Invalid form data" };
  }

  // Verify ownership (T-02-16: teacher can only update their own lesson)
  const lessonRows = await db
    .select()
    .from(lesson)
    .where(and(eq(lesson.id, lessonId), eq(lesson.teacherId, session.user.id)))
    .limit(1);

  if (!lessonRows[0]) {
    return { error: "Lesson not found" };
  }

  // Wrap delete + update + insert in a transaction to prevent orphaned sections (CR-02)
  const { sections } = parsed.data;
  await db.transaction(async (tx) => {
    // Delete all existing sections then re-insert in new order (Pitfall 3: section order fix)
    await tx.delete(lessonSection).where(eq(lessonSection.lessonId, lessonId));

    // Update lesson title
    await tx
      .update(lesson)
      .set({ title: parsed.data.title })
      .where(eq(lesson.id, lessonId));

    // Re-insert sections with sequential order values
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      await tx.insert(lessonSection).values({
        id: crypto.randomUUID(),
        lessonId,
        type: s.type,
        order: i,
        content: s.type !== "tab" ? s.content : (s.content ?? null),
        fileUrl: s.type === "tab" ? (s.fileUrl ?? null) : null,
        fileName: s.type === "tab" ? (s.fileName ?? null) : null,
        fileSize: s.type === "tab" ? (s.fileSize ?? null) : null,
        imageUrl: s.type === "tab" ? (s.imageUrl ?? null) : null,
      });
    }
  });

  revalidatePath("/dashboard/lessons");
  revalidatePath(`/dashboard/lessons/${lessonId}`);
  return { success: true };
}

export async function deleteLessonAction(
  lessonId: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  // Ownership enforced in WHERE clause (T-02-17: no row deleted if not owned)
  // FK cascade deletes lessonSection and assignment rows automatically
  await db
    .delete(lesson)
    .where(and(eq(lesson.id, lessonId), eq(lesson.teacherId, session.user.id)));

  revalidatePath("/dashboard/lessons");
  return { success: true };
}

export async function askQuestionAction(
  data: unknown
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return { error: "Not authenticated." };
  }

  if (!(await isEnabled("lesson-qa", session.user))) {
    return { error: "Questions aren't available." };
  }

  const parsed = askQuestionSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid question." };
  }

  const rows = await db
    .select()
    .from(assignment)
    .where(eq(assignment.id, parsed.data.assignmentId))
    .limit(1);
  const row = rows[0];

  // Only the assigned student may post; same error whether missing or not theirs
  if (!row || getThreadAccess(session.user, row) !== "post") {
    return { error: "Assignment not found." };
  }

  await db.insert(conversationMessage).values({
    id: crypto.randomUUID(),
    assignmentId: row.id,
    authorId: session.user.id,
    type: "text",
    content: parsed.data.content,
  });

  revalidatePath(`/dashboard/lessons/${row.lessonId}`);
  return { success: true };
}
