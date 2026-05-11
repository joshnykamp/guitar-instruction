import { describe, it } from "vitest";

// AUTH-01: Email/password signup creates user with correct role
// AUTH-06: Role field written at signup

describe("Email/password registration", () => {
  it.todo("rejects signup when role is not teacher or student");

  it.todo("accepts signup with valid teacher role");

  it.todo("accepts signup with valid student role");

  it.todo("rejects signup with password shorter than 8 characters");

  it.todo("creates user with role field set in database");
});
