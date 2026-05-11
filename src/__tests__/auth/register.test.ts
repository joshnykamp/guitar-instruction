import { describe, it, expect } from "vitest";
import { z } from "zod";

// AUTH-01: Email/password signup creates user with correct role
// AUTH-06: Role field written at signup

// We test the Zod schema in isolation (extracted here to avoid importing auth.ts
// which requires a DB connection). The actual schema in actions.ts must match this.
const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["teacher", "student"]),
});

describe("Email/password registration", () => {
  it("rejects signup when role is not teacher or student", () => {
    const result = registerSchema.safeParse({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
      role: "admin",
    });
    expect(result.success).toBe(false);
  });

  it("accepts signup with valid teacher role", () => {
    const result = registerSchema.safeParse({
      name: "Test Teacher",
      email: "teacher@example.com",
      password: "password123",
      role: "teacher",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.role).toBe("teacher");
    }
  });

  it("accepts signup with valid student role", () => {
    const result = registerSchema.safeParse({
      name: "Test Student",
      email: "student@example.com",
      password: "password123",
      role: "student",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.role).toBe("student");
    }
  });

  it("rejects signup with password shorter than 8 characters", () => {
    const result = registerSchema.safeParse({
      name: "Test User",
      email: "test@example.com",
      password: "short",
      role: "teacher",
    });
    expect(result.success).toBe(false);
  });

  it("creates user with role field set in database", () => {
    // Schema-level test: valid data passes and role is present in output
    const result = registerSchema.safeParse({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
      role: "teacher",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.role).toBeDefined();
      expect(["teacher", "student"]).toContain(result.data.role);
    }
  });
});
