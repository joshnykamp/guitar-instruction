"use server";

import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { saveChordTimerScoreSchema } from "@/lib/validations/chord-timer";

// CHOR-04: Save a chord timer score for the authenticated user
// T-05-01: auth check at action entry — reject unauthenticated requests
// T-05-02: Zod validates count range (0–999)
// T-05-03: Zod validates chordPair min length
export async function saveChordTimerScore(
  chordPair: string,
  count: number
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { error: "Not authenticated." };
  }

  const parsed = saveChordTimerScoreSchema.safeParse({ chordPair, count });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  await db.insert(chordTimerScore).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    chordPair: parsed.data.chordPair,
    count: parsed.data.count,
  });

  return { success: true };
}
