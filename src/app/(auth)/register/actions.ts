"use server";

import { auth } from "@/lib/auth";
import { registerSchema } from "@/lib/validations/auth";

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

  try {
    const result = await auth.api.signUpEmail({
      body: { name, email, password, role },
    });

    if (!result || !result.user) {
      return { error: "Something went wrong. Please try again." };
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
