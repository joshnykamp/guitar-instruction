"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teacherInvite, teacherStudent } from "@/lib/db/schema";
import { and, eq, gt } from "drizzle-orm";
import { registerSchema } from "@/lib/validations/auth";
import { joinCodeSchema } from "@/lib/validations/roster";

export type { RegisterInput } from "@/lib/validations/auth";

export async function registerAction(formData: FormData): Promise<{ error: string } | { success: true }> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    const firstError = parsed.error.issues[0];
    return { error: firstError?.message ?? "Invalid form data" };
  }

  const { name, email, password, role } = parsed.data;

  // Optional join code — only relevant for students
  const rawJoinCode = formData.get("joinCode");
  const joinCode =
    role === "student" && typeof rawJoinCode === "string" && rawJoinCode.length === 6
      ? rawJoinCode.toUpperCase()
      : null;

  try {
    const result = await auth.api.signUpEmail({
      body: { name, email, password, role },
    });

    if (!result || !result.user) {
      return { error: "Something went wrong. Please try again." };
    }

    // If a valid join code was provided, redeem it now using the new user's id directly.
    // We can't use redeemJoinCodeAction here because the session cookie isn't set yet.
    if (joinCode) {
      const codeParsed = joinCodeSchema.safeParse({ code: joinCode });
      if (codeParsed.success) {
        const [invite] = await db
          .select()
          .from(teacherInvite)
          .where(and(eq(teacherInvite.code, codeParsed.data.code), gt(teacherInvite.expiresAt, new Date())))
          .limit(1);

        if (invite) {
          await db
            .insert(teacherStudent)
            .values({ id: crypto.randomUUID(), teacherId: invite.teacherId, studentId: result.user.id })
            .onConflictDoNothing();
        }
      }
    }

    return { success: true };
  } catch (err: unknown) {
    // Better Auth throws on duplicate email
    if (err && typeof err === "object" && "body" in err) {
      const body = (err as { body?: { message?: string } }).body;
      if (body?.message?.toLowerCase().includes("email")) {
        return {
          error: "An account with this email already exists. Sign in instead.",
        };
      }
    }
    return { error: "Something went wrong. Please try again." };
  }
}
