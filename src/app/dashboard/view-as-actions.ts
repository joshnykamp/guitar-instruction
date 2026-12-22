"use server";

import { cookies, headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { isEnabled } from "@/lib/flags";
import { VIEW_AS_COOKIE } from "@/lib/view-as";

const modeSchema = z.enum(["teacher", "student"]);

export async function setViewAsModeAction(
  mode: string
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { error: "Not authenticated." };
  }

  if (session.user.role !== "admin") {
    return { error: "Only admins can switch mode." };
  }

  if (!(await isEnabled("admin-view-as", session.user))) {
    return { error: "Not available." };
  }

  const parsed = modeSchema.safeParse(mode);
  if (!parsed.success) {
    return { error: "Invalid mode." };
  }

  const cookieStore = await cookies();
  cookieStore.set(VIEW_AS_COOKIE, parsed.data, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  return { success: true };
}
