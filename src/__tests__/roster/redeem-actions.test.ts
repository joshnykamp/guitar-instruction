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

describe("redeem actions — schema validation", () => {
  it("rejects empty code", () => {
    const result = joinCodeSchema.safeParse({ code: "" });
    expect(result.success).toBe(false);
  });

  it("rejects code with digit 0", () => {
    const result = joinCodeSchema.safeParse({ code: "ABC0DE" });
    expect(result.success).toBe(false);
  });

  it("rejects code with letter O", () => {
    // "O" is not in [A-HJ-NP-Z] range — excluded because it is between N and P
    const result = joinCodeSchema.safeParse({ code: "ABCODE" });
    expect(result.success).toBe(false);
  });

  it.todo("redeemJoinCodeAction rejects non-students");
  it.todo("redeemJoinCodeAction returns error for expired code");
  it.todo("redeemJoinCodeAction returns error for already-connected student");
});
