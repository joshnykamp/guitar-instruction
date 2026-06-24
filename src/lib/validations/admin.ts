import { z } from "zod";

// Role enum used by admin actions — includes "admin" unlike the registration schema
export const adminRoleEnum = z.enum(["teacher", "student", "admin"]);

export const setRoleSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  role: adminRoleEnum,
});

export const updateEmailSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  email: z.string().email("Enter a valid email address"),
});

export const banUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  banReason: z.string().optional(),
});

export const removeUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export const passwordResetSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export type AdminRole = z.infer<typeof adminRoleEnum>;
export type SetRoleInput = z.infer<typeof setRoleSchema>;
export type UpdateEmailInput = z.infer<typeof updateEmailSchema>;
export type BanUserInput = z.infer<typeof banUserSchema>;
export type RemoveUserInput = z.infer<typeof removeUserSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
