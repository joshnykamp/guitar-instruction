import { z } from "zod";

// CHOR-03: Zod schema for saving a chord timer score
// Plain file — NO "use server" directive (would break zodResolver on client)
export const saveChordTimerScoreSchema = z.object({
  chordPair: z.string().min(3, "Select at least 2 chords."),
  count: z.coerce
    .number()
    .int()
    .min(0, "Count must be 0 or greater.")
    .max(999, "Enter a number between 0 and 999."),
});

export type SaveChordTimerScoreInput = z.infer<typeof saveChordTimerScoreSchema>;
