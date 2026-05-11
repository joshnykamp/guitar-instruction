"use server";

import { auth } from "@/lib/auth";
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(1, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["teacher", "student"], {
    error: "Select a role to continue.",
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;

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
