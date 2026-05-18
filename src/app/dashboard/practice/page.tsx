import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import dynamic from "next/dynamic";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { ChordTimerClient } from "@/components/chord-timer/chord-timer-client";
import { FretboardClient } from "@/components/fretboard/fretboard-client";
import { MetronomeWrapper } from "@/components/metronome/metronome-wrapper";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// T-05-04: Query scoped to session.user.id — users can only see their own scores
export default async function PracticePage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }

  // Fetch this user's chord timer score history, newest first
  const scores = await db
    .select()
    .from(chordTimerScore)
    .where(eq(chordTimerScore.userId, session.user.id))
    .orderBy(desc(chordTimerScore.recordedAt));

  return (
    <div>
      <h1 className="text-xl font-semibold text-foreground mb-6">
        Practice Tools
      </h1>
      <Tabs defaultValue="chord-timer" className="w-full">
        <TabsList>
          <TabsTrigger value="chord-timer">Chord Timer</TabsTrigger>
          <TabsTrigger value="fretboard">Fretboard</TabsTrigger>
          <TabsTrigger value="metronome">Metronome</TabsTrigger>
        </TabsList>
        <TabsContent value="chord-timer">
          <ChordTimerClient initialScores={scores} />
        </TabsContent>
        <TabsContent value="fretboard">
          <FretboardClient />
        </TabsContent>
        <TabsContent value="metronome" forceMount className="data-[state=inactive]:hidden">
          <MetronomeWrapper />
        </TabsContent>
      </Tabs>
    </div>
  );
}
