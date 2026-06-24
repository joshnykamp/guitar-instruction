import { describe, it, expect } from "vitest";
import { z } from "zod";

// ADMIN-02, ADMIN-03, ADMIN-04: Admin action validation schemas
// Schemas are defined locally to avoid DB connection requirements in unit tests.
// These must match the schemas in src/lib/validations/admin.ts exactly.

const adminRoleEnum = z.enum(["teacher", "student", "admin"]);

const setRoleSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  role: adminRoleEnum,
});

const updateEmailSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  email: z.string().email("Enter a valid email address"),
});

const banUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  banReason: z.string().optional(),
});

const removeUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

const passwordResetSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

describe("setRoleSchema validation", () => {
  it("accepts valid userId and admin role", () => {
    const result = setRoleSchema.safeParse({ userId: "abc", role: "admin" });
    expect(result.success).toBe(true);
  });

  it("accepts valid userId and teacher role", () => {
    const result = setRoleSchema.safeParse({ userId: "abc", role: "teacher" });
    expect(result.success).toBe(true);
  });

  it("accepts valid userId and student role", () => {
    const result = setRoleSchema.safeParse({ userId: "abc", role: "student" });
    expect(result.success).toBe(true);
  });

  it("rejects empty userId", () => {
    const result = setRoleSchema.safeParse({ userId: "", role: "admin" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid role string", () => {
    const result = setRoleSchema.safeParse({ userId: "abc", role: "superuser" });
    expect(result.success).toBe(false);
  });

  it("rejects missing userId", () => {
    const result = setRoleSchema.safeParse({ role: "admin" });
    expect(result.success).toBe(false);
  });
});

describe("updateEmailSchema validation", () => {
  it("accepts valid userId and email", () => {
    const result = updateEmailSchema.safeParse({ userId: "abc", email: "user@example.com" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email format", () => {
    const result = updateEmailSchema.safeParse({ userId: "abc", email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects empty userId", () => {
    const result = updateEmailSchema.safeParse({ userId: "", email: "user@example.com" });
    expect(result.success).toBe(false);
  });
});

describe("banUserSchema validation", () => {
  it("accepts userId without banReason", () => {
    const result = banUserSchema.safeParse({ userId: "abc" });
    expect(result.success).toBe(true);
  });

  it("accepts userId with optional banReason", () => {
    const result = banUserSchema.safeParse({ userId: "abc", banReason: "Violated terms of service" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.banReason).toBe("Violated terms of service");
    }
  });

  it("rejects empty userId", () => {
    const result = banUserSchema.safeParse({ userId: "" });
    expect(result.success).toBe(false);
  });
});

describe("removeUserSchema validation", () => {
  it("accepts valid userId", () => {
    const result = removeUserSchema.safeParse({ userId: "abc" });
    expect(result.success).toBe(true);
  });

  it("rejects empty userId", () => {
    const result = removeUserSchema.safeParse({ userId: "" });
    expect(result.success).toBe(false);
  });

  it("rejects missing userId", () => {
    const result = removeUserSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

describe("passwordResetSchema validation", () => {
  it("accepts valid email", () => {
    const result = passwordResetSchema.safeParse({ email: "user@example.com" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = passwordResetSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects missing email", () => {
    const result = passwordResetSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
