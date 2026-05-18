import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { eq, asc, and } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  lesson,
  lessonSection,
  assignment,
  lessonCompletion,
  user,
} from "@/lib/db/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LessonSectionCard } from "@/components/lessons/lesson-section-card";
import { YouTubeEmbed } from "@/components/lessons/youtube-embed";
import { MarkCompleteButton } from "@/components/lessons/mark-complete-button";
import { DeleteLessonButton } from "@/components/lessons/delete-lesson-button";
import { ChordDiagramRow } from "@/components/chord-diagrams/chord-diagram-row";

const SECTION_TYPE_LABELS: Record<string, string> = {
  notes: "Notes",
  youtube: "Video",
  tab: "Tab",
  goals: "Goals",
};

// Tab order for student view (D-11)
const TAB_ORDER = ["notes", "youtube", "tab", "goals"] as const;

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role as string;

  // Guard: only teachers and students may access lesson detail (CR-01)
  if (role !== "teacher" && role !== "student") {
    redirect("/dashboard");
  }

  const { id } = await params;

  // Fetch the lesson
  const lessonRows = await db
    .select()
    .from(lesson)
    .where(eq(lesson.id, id))
    .limit(1);

  const lessonData = lessonRows[0];
  if (!lessonData) {
    notFound();
  }

  const isStudent = role === "student";

  // ── Student view ──────────────────────────────────────────────────────────

  if (isStudent) {
    // Verify student has an assignment for this lesson (T-02-13: information disclosure mitigation)
    const assignmentRows = await db
      .select()
      .from(assignment)
      .where(
        and(
          eq(assignment.lessonId, id),
          eq(assignment.studentId, session.user.id)
        )
      )
      .limit(1);

    const studentAssignment = assignmentRows[0];
    if (!studentAssignment) {
      redirect("/dashboard");
    }

    // Fetch sections ordered by position
    const sections = await db
      .select()
      .from(lessonSection)
      .where(eq(lessonSection.lessonId, id))
      .orderBy(asc(lessonSection.order));

    // Fetch teacher name
    const teacherRows = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, lessonData.teacherId))
      .limit(1);
    const teacherName = teacherRows[0]?.name ?? "Your teacher";

    // Check if lesson is already completed
    const completionRows = await db
      .select()
      .from(lessonCompletion)
      .where(eq(lessonCompletion.assignmentId, studentAssignment.id))
      .limit(1);
    const completion = completionRows[0];

    // Determine which section types are present in order (D-11)
    const presentTypes = TAB_ORDER.filter((type) =>
      sections.some((s) => s.type === type)
    );

    const chordsSection = sections.find((s) => s.type === "chords");
    const chordNames: string[] = chordsSection?.content
      ? (JSON.parse(chordsSection.content) as string[])
      : [];

    return (
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {lessonData.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              From {teacherName}
            </p>
          </div>
          <div className="shrink-0">
            <MarkCompleteButton
              assignmentId={studentAssignment.id}
              isCompleted={!!completion}
              completedAt={completion?.completedAt?.toISOString() ?? null}
            />
          </div>
        </div>

        {/* Chord block — only renders if chords section present */}
        {chordNames.length > 0 && (
          <>
            <Separator />
            <ChordDiagramRow chordNames={chordNames} />
            <Separator />
          </>
        )}

        {/* Tabbed section content (D-11) */}
        {presentTypes.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            This lesson has no content yet.
          </p>
        ) : (
          <div className="mt-8">
            <Tabs defaultValue={presentTypes[0]}>
              <TabsList>
                {presentTypes.map((type) => (
                  <TabsTrigger key={type} value={type}>
                    {SECTION_TYPE_LABELS[type]}
                  </TabsTrigger>
                ))}
              </TabsList>

              {/* Notes tab */}
              {presentTypes.includes("notes") && (
                <TabsContent value="notes" className="mt-4">
                  <div className="flex flex-col gap-4">
                    {sections
                      .filter((s) => s.type === "notes")
                      .map((s, index, arr) => (
                        <div key={s.id}>
                          <div className="whitespace-pre-wrap text-foreground">
                            {s.content}
                          </div>
                          {index < arr.length - 1 && (
                            <Separator className="mt-4" />
                          )}
                        </div>
                      ))}
                  </div>
                </TabsContent>
              )}

              {/* Video tab */}
              {presentTypes.includes("youtube") && (
                <TabsContent value="youtube" className="mt-4">
                  <div className="flex flex-col gap-6">
                    {sections
                      .filter((s) => s.type === "youtube")
                      .map((s) =>
                        s.content ? (
                          <YouTubeEmbed
                            key={s.id}
                            videoId={s.content}
                            title={lessonData.title}
                            sectionNumber={s.order + 1}
                          />
                        ) : null
                      )}
                  </div>
                </TabsContent>
              )}

              {/* Tab tab */}
              {presentTypes.includes("tab") && (
                <TabsContent value="tab" className="mt-4">
                  <div className="flex flex-col gap-4">
                    {sections
                      .filter((s) => s.type === "tab")
                      .map((s) => (
                        <div key={s.id}>
                          {s.fileUrl ? (
                            <LessonSectionCard
                              type="tab"
                              content={s.content}
                              fileUrl={s.fileUrl}
                              fileName={s.fileName}
                              fileSize={s.fileSize}
                              order={s.order}
                              lessonTitle={lessonData.title}
                              sectionId={s.id}
                            />
                          ) : s.content ? (
                            <pre className="font-mono text-sm overflow-x-auto bg-muted p-4 rounded-md whitespace-pre">
                              {s.content}
                            </pre>
                          ) : null}
                        </div>
                      ))}
                  </div>
                </TabsContent>
              )}

              {/* Goals tab */}
              {presentTypes.includes("goals") && (
                <TabsContent value="goals" className="mt-4">
                  <div className="flex flex-col gap-4">
                    {sections
                      .filter((s) => s.type === "goals")
                      .map((s, index, arr) => (
                        <div key={s.id}>
                          <div className="whitespace-pre-wrap text-foreground">
                            {s.content}
                          </div>
                          {index < arr.length - 1 && (
                            <Separator className="mt-4" />
                          )}
                        </div>
                      ))}
                  </div>
                </TabsContent>
              )}
            </Tabs>
          </div>
        )}
      </div>
    );
  }

  // ── Teacher view ──────────────────────────────────────────────────────────

  // Teacher must own this lesson
  if (lessonData.teacherId !== session.user.id) {
    redirect("/dashboard");
  }

  // Fetch sections in order
  const sections = await db
    .select()
    .from(lessonSection)
    .where(eq(lessonSection.lessonId, id))
    .orderBy(asc(lessonSection.order));

  const chordsSection = sections.find((s) => s.type === "chords");
  const chordNames: string[] = chordsSection?.content
    ? (JSON.parse(chordsSection.content) as string[])
    : [];

  // Fetch assignments for this lesson with student info and completion status
  const assignmentRows = await db
    .select({
      assignmentId: assignment.id,
      studentId: assignment.studentId,
      studentName: user.name,
      assignedAt: assignment.createdAt,
      completedAt: lessonCompletion.completedAt,
    })
    .from(assignment)
    .leftJoin(user, eq(assignment.studentId, user.id))
    .leftJoin(
      lessonCompletion,
      eq(lessonCompletion.assignmentId, assignment.id)
    )
    .where(eq(assignment.lessonId, id));

  const sectionCount = sections.length;
  const uniqueTypes = Array.from(new Set(sections.map((s) => s.type)));

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <h1 className="text-2xl font-semibold text-foreground">
        {lessonData.title}
      </h1>

      {/* Metadata row */}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>
          {sectionCount} {sectionCount === 1 ? "section" : "sections"}
        </span>
        {uniqueTypes.map((type) => (
          <Badge key={type} variant="secondary">
            {SECTION_TYPE_LABELS[type] ?? type}
          </Badge>
        ))}
      </div>

      {/* Action row */}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild>
          <Link href={`/dashboard/assignments?lesson=${id}`}>
            Assign to student
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/dashboard/lessons/${id}/edit`}>Edit lesson</Link>
        </Button>
        <DeleteLessonButton lessonId={id} />
      </div>

      {/* Chord block — only renders if chords section present */}
      {chordNames.length > 0 && (
        <>
          <Separator />
          <ChordDiagramRow chordNames={chordNames} />
          <Separator />
        </>
      )}

      {/* Sections (exclude chords — displayed above in ChordDiagramRow) */}
      <div className="mt-8 flex flex-col gap-4">
        {sections
          .filter((s) => s.type !== "chords")
          .map((s) => (
            <LessonSectionCard
              key={s.id}
              type={s.type as "notes" | "youtube" | "tab" | "goals"}
              content={s.content}
              fileUrl={s.fileUrl}
              fileName={s.fileName}
              fileSize={s.fileSize}
              order={s.order}
              lessonTitle={lessonData.title}
              sectionId={s.id}
            />
          ))}
      </div>

      {/* Assignments */}
      <div className="mt-10">
        <h2 className="text-xl font-semibold text-foreground">Assignments</h2>
        <div className="mt-4">
          {assignmentRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This lesson hasn&apos;t been assigned yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {assignmentRows.map((a) => (
                <div
                  key={a.assignmentId}
                  className="flex items-center justify-between rounded-md border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {a.studentName ?? "Unknown student"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Assigned {formatDate(a.assignedAt)}
                    </p>
                  </div>
                  {a.completedAt ? (
                    <Badge className="bg-emerald-400/10 text-emerald-400 border-0">
                      Completed {formatDate(a.completedAt)}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">In progress</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
