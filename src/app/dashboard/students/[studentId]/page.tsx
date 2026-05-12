import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teacherStudent, user } from "@/lib/db/schema";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ScoreHistoryTable } from "@/components/roster/score-history-table";

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || session.user.role !== "teacher") {
    redirect("/login");
  }

  // IDOR protection (T-03-11): verify teacher has this student in their roster
  const rosterRows = await db
    .select({ id: teacherStudent.id })
    .from(teacherStudent)
    .where(
      and(
        eq(teacherStudent.teacherId, session.user.id),
        eq(teacherStudent.studentId, studentId)
      )
    )
    .limit(1);

  if (rosterRows.length === 0) {
    redirect("/dashboard/students");
  }

  // Fetch student info
  const studentRows = await db
    .select({ name: user.name, email: user.email, image: user.image })
    .from(user)
    .where(eq(user.id, studentId))
    .limit(1);

  if (studentRows.length === 0) {
    redirect("/dashboard/students");
  }

  const student = studentRows[0];

  return (
    <div>
      {/* Back link */}
      <Link
        href="/dashboard/students"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Students
      </Link>

      {/* Student header */}
      <div className="flex items-center gap-4">
        <Avatar className="h-12 w-12">
          {student.image && (
            <AvatarImage src={student.image} alt={student.name} />
          )}
          <AvatarFallback>{student.name.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-semibold">{student.name}</h1>
          <p className="text-sm text-muted-foreground">{student.email}</p>
        </div>
      </div>

      <Separator className="my-6" />

      {/* Score history section */}
      <h2 className="text-base font-semibold mb-4">Chord Timer Score History</h2>
      <ScoreHistoryTable />
    </div>
  );
}
