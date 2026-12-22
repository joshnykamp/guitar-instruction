import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { eq, asc, and } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { lesson, lessonSection } from "@/lib/db/schema";
import { LessonBuilder } from "@/components/lessons/lesson-builder";

export default async function EditLessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  // Only teachers can edit lessons
  if ((await getEffectiveRole(session.user)) !== "teacher") {
    redirect("/dashboard");
  }

  const { id } = await params;

  // Query lesson with ownership check (T-02-19: information disclosure mitigation)
  const lessonRows = await db
    .select()
    .from(lesson)
    .where(and(eq(lesson.id, id), eq(lesson.teacherId, session.user.id)))
    .limit(1);

  const lessonData = lessonRows[0];
  if (!lessonData) {
    notFound();
  }

  // Fetch sections ordered by position (Pitfall 3: always ORDER BY order ASC)
  const sections = await db
    .select()
    .from(lessonSection)
    .where(eq(lessonSection.lessonId, id))
    .orderBy(asc(lessonSection.order));

  // Map DB sections to SectionDraft format for LessonBuilder
  const initialSections = sections.map((s) => {
    const tabFormat = s.fileUrl ? "file" : s.imageUrl ? "image" : "text";
    return {
      id: s.id,
      type: s.type as "notes" | "youtube" | "tab" | "goals",
      content: s.content ?? "",
      fileUrl: s.fileUrl ?? undefined,
      fileName: s.fileName ?? undefined,
      fileSize: s.fileSize ?? undefined,
      imageUrl: s.imageUrl ?? undefined,
      tabFormat: tabFormat as "text" | "file" | "image",
      imageInputMode: (tabFormat === "image" ? "upload" : undefined) as "upload" | "url" | undefined,
    };
  });

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-6">
        Edit lesson
      </h1>
      <LessonBuilder
        mode="edit"
        initialTitle={lessonData.title}
        initialSections={initialSections}
        lessonId={id}
      />
    </div>
  );
}
