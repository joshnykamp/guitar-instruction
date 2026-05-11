import { describe, it } from "vitest";

// AUTH-06: Role field validation and setRoleAction

describe("User role management", () => {
  it.todo("role field only accepts teacher or student values");

  it.todo("null role is valid for new OAuth user mid-onboarding");

  it.todo("setRoleAction rejects invalid role string");

  it.todo("setRoleAction updates user role in database");
});
