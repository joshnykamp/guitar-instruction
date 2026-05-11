"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { lesson, lessonSection } from "@/lib/db/schema";
import { createLessonSchema } from "@/lib/validations/lesson";

export async function createLessonAction(
  data: unknown
): Promise<{ error: string } | { success: true; id: string }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || session.user.role !== "teacher") {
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
    });
  }

  revalidatePath("/dashboard/lessons");
  return { success: true, id: lessonId };
}
