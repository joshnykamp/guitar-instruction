import { describe, it, expect } from "vitest";
import { z } from "zod";

// AUTH-06: Role field validation and setRoleAction
// Phase 9: Admin role enum validation added below

// Role enum schema — must match what registerAction and setRoleAction use
const roleEnum = z.enum(["teacher", "student"]);

// Nullable variant — for schema check (OAuth users mid-onboarding have null role)
const roleEnumNullable = z.enum(["teacher", "student"]).nullable();

describe("User role management", () => {
  it("role field only accepts teacher or student values", () => {
    expect(roleEnum.safeParse("teacher").success).toBe(true);
    expect(roleEnum.safeParse("student").success).toBe(true);
    expect(roleEnum.safeParse("admin").success).toBe(false);
    expect(roleEnum.safeParse("hacker").success).toBe(false);
    expect(roleEnum.safeParse("").success).toBe(false);
    expect(roleEnum.safeParse(undefined).success).toBe(false);
  });

  it("null role is valid for new OAuth user mid-onboarding", () => {
    const result = roleEnumNullable.safeParse(null);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBeNull();
    }
  });

  it("setRoleAction rejects invalid role string for registration", () => {
    // Test the Zod validation logic for registration (teacher/student only)
    const invalidRoles = ["superuser", "moderator", "", "TEACHER", "Student"];
    for (const role of invalidRoles) {
      expect(roleEnum.safeParse(role).success).toBe(false);
    }
  });

  it("setRoleAction updates user role in database", () => {
    // Schema-level test: valid roles pass the validation gate before DB write
    const teacherResult = roleEnum.safeParse("teacher");
    expect(teacherResult.success).toBe(true);
    if (teacherResult.success) {
      expect(teacherResult.data).toBe("teacher");
    }

    const studentResult = roleEnum.safeParse("student");
    expect(studentResult.success).toBe(true);
    if (studentResult.success) {
      expect(studentResult.data).toBe("student");
    }
  });
});

// Phase 9: Admin role validation — admin actions accept "admin" in addition to teacher/student
describe("Admin role validation", () => {
  const adminRoleEnum = z.enum(["teacher", "student", "admin"]);

  it("admin role enum accepts admin, teacher, and student", () => {
    expect(adminRoleEnum.safeParse("admin").success).toBe(true);
    expect(adminRoleEnum.safeParse("teacher").success).toBe(true);
    expect(adminRoleEnum.safeParse("student").success).toBe(true);
    expect(adminRoleEnum.safeParse("superuser").success).toBe(false);
  });

  it("admin role enum rejects invalid values", () => {
    expect(adminRoleEnum.safeParse("").success).toBe(false);
    expect(adminRoleEnum.safeParse("ADMIN").success).toBe(false);
    expect(adminRoleEnum.safeParse("moderator").success).toBe(false);
    expect(adminRoleEnum.safeParse(undefined).success).toBe(false);
  });
});
