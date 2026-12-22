"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { teacherInvite, teacherStudent } from "@/lib/db/schema";
import { eq, and, gt, desc } from "drizzle-orm";
import { joinCodeSchema } from "@/lib/validations/roster";
import { generateJoinCode } from "@/lib/utils";

export async function generateInviteAction(): Promise<
  { error: string } | { success: true; code: string; expiresAt: Date }
> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  // Expire any current active invite for this teacher (T-03-05)
  await db
    .update(teacherInvite)
    .set({ expiresAt: new Date() })
    .where(
      and(
        eq(teacherInvite.teacherId, session.user.id),
        gt(teacherInvite.expiresAt, new Date())
      )
    );

  // Generate new invite code and insert row
  const code = generateJoinCode();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await db.insert(teacherInvite).values({
    id: crypto.randomUUID(),
    teacherId: session.user.id,
    code,
    expiresAt,
  });

  revalidatePath("/dashboard/students");
  return { success: true, code, expiresAt };
}

export async function removeStudentAction(
  studentId: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    return { error: "Unauthorized" };
  }

  // T-03-04: WHERE clause includes BOTH teacherId and studentId to prevent IDOR
  await db
    .delete(teacherStudent)
    .where(
      and(
        eq(teacherStudent.teacherId, session.user.id),
        eq(teacherStudent.studentId, studentId)
      )
    );

  revalidatePath("/dashboard/students");
  return { success: true };
}

export async function redeemJoinCodeAction(
  code: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || session.user.role !== "student") {
    return { error: "Unauthorized" };
  }

  // Validate code format (T-03-07)
  const parsed = joinCodeSchema.safeParse({ code });
  if (!parsed.success) {
    return {
      error:
        "This code is invalid or has expired. Ask your teacher for a new link.",
    };
  }

  // Query active invite
  const [invite] = await db
    .select()
    .from(teacherInvite)
    .where(
      and(
        eq(teacherInvite.code, parsed.data.code),
        gt(teacherInvite.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!invite) {
    return {
      error:
        "This code is invalid or has expired. Ask your teacher for a new link.",
    };
  }

  // Check if already connected to this teacher (D-08)
  const [existing] = await db
    .select()
    .from(teacherStudent)
    .where(
      and(
        eq(teacherStudent.teacherId, invite.teacherId),
        eq(teacherStudent.studentId, session.user.id)
      )
    )
    .limit(1);

  if (existing) {
    return {
      error:
        "You're already connected to this teacher. Go to your dashboard to see your lessons.",
    };
  }

  // Insert teacher-student relationship (T-03-08: .onConflictDoNothing() + uniqueIndex)
  await db
    .insert(teacherStudent)
    .values({
      id: crypto.randomUUID(),
      teacherId: invite.teacherId,
      studentId: session.user.id,
    })
    .onConflictDoNothing();

  revalidatePath("/dashboard/students");
  revalidatePath("/dashboard", "layout");
  return { success: true };
}

// Not exported as a Server Action — helper used by the roster page Server Component
export async function getActiveInvite(
  teacherId: string
): Promise<typeof teacherInvite.$inferSelect | null> {
  const [invite] = await db
    .select()
    .from(teacherInvite)
    .where(
      and(
        eq(teacherInvite.teacherId, teacherId),
        gt(teacherInvite.expiresAt, new Date())
      )
    )
    .orderBy(desc(teacherInvite.createdAt))
    .limit(1);

  return invite ?? null;
}
