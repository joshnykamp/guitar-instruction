import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import Link from "next/link";
import { eq, desc, asc } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { lesson, lessonSection } from "@/lib/db/schema";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const SECTION_TYPE_LABELS: Record<string, string> = {
  notes: "Notes",
  youtube: "Video",
  tab: "Tab",
  goals: "Goals",
};

export default async function LessonsPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  // Single JOIN query — avoids N+1 section fetches (WR-04)
  const rows = await db
    .select({
      id: lesson.id,
      title: lesson.title,
      createdAt: lesson.createdAt,
      sectionType: lessonSection.type,
    })
    .from(lesson)
    .leftJoin(lessonSection, eq(lessonSection.lessonId, lesson.id))
    .where(eq(lesson.teacherId, session.user.id))
    .orderBy(desc(lesson.createdAt), asc(lessonSection.order));

  // Group rows by lesson ID preserving creation-date order
  const lessonMap = new Map<
    string,
    { id: string; title: string; createdAt: Date; sectionTypes: string[] }
  >();
  for (const row of rows) {
    if (!lessonMap.has(row.id)) {
      lessonMap.set(row.id, {
        id: row.id,
        title: row.title,
        createdAt: row.createdAt,
        sectionTypes: [],
      });
    }
    if (row.sectionType) {
      lessonMap.get(row.id)!.sectionTypes.push(row.sectionType);
    }
  }
  const lessonsWithSections = Array.from(lessonMap.values());

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-foreground">Lessons</h1>
        <Button asChild>
          <Link href="/dashboard/lessons/new">Create lesson</Link>
        </Button>
      </div>

      <div className="mt-6">
        {lessonsWithSections.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            heading="No lessons yet"
            body="Create your first lesson to start building your curriculum."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {lessonsWithSections.map((l) => {
              const sectionCount = l.sectionTypes.length;
              const uniqueTypes = Array.from(new Set(l.sectionTypes));

              return (
                <Card key={l.id} className="hover:bg-muted/50 transition-colors">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/dashboard/lessons/${l.id}`}
                        className="font-semibold text-foreground hover:underline flex-1"
                      >
                        {l.title}
                      </Link>
                      <div className="flex gap-1 shrink-0">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                        >
                          <Link href={`/dashboard/lessons/${l.id}/edit`}>
                            Edit
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs hover:text-destructive hover:bg-destructive/10"
                          disabled
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">
                      {sectionCount}{" "}
                      {sectionCount === 1 ? "section" : "sections"}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {uniqueTypes.map((type) => (
                        <Badge key={type} variant="secondary">
                          {SECTION_TYPE_LABELS[type] ?? type}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
