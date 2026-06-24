"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  setRoleSchema,
  updateEmailSchema,
  banUserSchema,
  removeUserSchema,
  passwordResetSchema,
} from "@/lib/validations/admin";

async function requireAdmin(): Promise<
  { error: "Unauthorized" } | { session: Awaited<ReturnType<typeof auth.api.getSession>> }
> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || (session.user.role as string) !== "admin") {
    return { error: "Unauthorized" } as const;
  }
  return { session } as const;
}

export async function setRoleAction(
  userId: string,
  role: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const parsed = setRoleSchema.safeParse({ userId, role });
  if (!parsed.success) {
    return { error: "Failed to update role. The change was not saved." };
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await auth.api.setRole({
      body: { userId: parsed.data.userId, role: parsed.data.role as any },
      headers: await headers(),
    });
  } catch {
    return { error: "Failed to update role. The change was not saved." };
  }

  revalidatePath("/admin/users");
  return { success: true };
}

export async function banUserAction(
  userId: string,
  banReason?: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const parsed = banUserSchema.safeParse({ userId, banReason });
  if (!parsed.success) {
    return { error: "Failed to suspend account. Try again." };
  }

  try {
    await auth.api.banUser({
      body: {
        userId: parsed.data.userId,
        banReason: parsed.data.banReason || "Account suspended by admin",
      },
      headers: await headers(),
    });
  } catch {
    return { error: "Failed to suspend account. Try again." };
  }

  revalidatePath("/admin/users");
  return { success: true };
}

export async function unbanUserAction(
  userId: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  if (!userId || userId.trim() === "") {
    return { error: "Failed to unsuspend account. Try again." };
  }

  try {
    await auth.api.unbanUser({
      body: { userId },
      headers: await headers(),
    });
  } catch {
    return { error: "Failed to unsuspend account. Try again." };
  }

  revalidatePath("/admin/users");
  return { success: true };
}

export async function removeUserAction(
  userId: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const parsed = removeUserSchema.safeParse({ userId });
  if (!parsed.success) {
    return { error: "Failed to delete account. Try again." };
  }

  try {
    await auth.api.removeUser({
      body: { userId: parsed.data.userId },
      headers: await headers(),
    });
  } catch {
    return { error: "Failed to delete account. Try again." };
  }

  revalidatePath("/admin/users");
  return { success: true };
}

export async function updateEmailAction(
  userId: string,
  email: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const parsed = updateEmailSchema.safeParse({ userId, email });
  if (!parsed.success) {
    return { error: "Failed to update email. Check the address and try again." };
  }

  try {
    await auth.api.adminUpdateUser({
      body: { userId: parsed.data.userId, data: { email: parsed.data.email } },
      headers: await headers(),
    });
  } catch {
    return { error: "Failed to update email. Check the address and try again." };
  }

  revalidatePath("/admin/users");
  return { success: true };
}

export async function requestPasswordResetAction(
  email: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return { error: guard.error };

  const parsed = passwordResetSchema.safeParse({ email });
  if (!parsed.success) {
    return { error: "Failed to send reset email. Try again." };
  }

  try {
    await auth.api.requestPasswordReset({
      body: {
        email: parsed.data.email,
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || ""}/reset-password`,
      },
    });
  } catch {
    return { error: "Failed to send reset email. Try again." };
  }

  return { success: true };
}
