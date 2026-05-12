import { z } from "zod";

// T-03-03: schema lives in plain module (no "use server") so it can be used
// on both client (zodResolver) and server without leaking server code to the bundle.

// Join code validation — 6 uppercase chars from SAFE_CHARS alphabet
// Regex /^[A-HJ-NP-Z2-9]+$/ explicitly excludes:
//   Letters: I (between H and J), L (between K and M), O (between N and P)
//   Digits: 0 and 1 (range starts at 2)
export const joinCodeSchema = z.object({
  code: z
    .string()
    .length(6, "Join code must be 6 characters")
    .regex(/^[A-HJ-NP-Z2-9]+$/, "Invalid join code format")
    .transform((val) => val.toUpperCase()),
});

export type JoinCodeInput = z.infer<typeof joinCodeSchema>;
