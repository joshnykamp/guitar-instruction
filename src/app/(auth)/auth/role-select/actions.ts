"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

const roleSchema = z.enum(["teacher", "student"]);

export async function setRoleAction(role: string) {
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) {
    return { error: "Invalid role" };
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  await db.update(user).set({ role: parsed.data }).where(eq(user.id, session.user.id));
  redirect("/dashboard");
}
