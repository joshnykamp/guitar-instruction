import { describe, it, expect } from "vitest";
import { z } from "zod";

// Inline schema copy — avoids importing "use server" action files or DB modules
// Must match src/lib/validations/roster.ts joinCodeSchema
const joinCodeSchema = z.object({
  code: z
    .string()
    .length(6, "Join code must be 6 characters")
    .regex(/^[A-HJ-NP-Z2-9]+$/, "Invalid join code format")
    .transform((val) => val.toUpperCase()),
});

describe("invite actions — schema validation", () => {
  it("rejects code format that would be used by non-6-char input", () => {
    const result = joinCodeSchema.safeParse({ code: "ABC23" });
    expect(result.success).toBe(false);
  });

  it.todo("generateInviteAction rejects non-teachers");
  it.todo("generateInviteAction invalidates previous active invite before creating new one");
  it.todo("generateInviteAction creates invite with 7-day expiry");
});
