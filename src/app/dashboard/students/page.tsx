import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, and, gt, desc } from "drizzle-orm";
import { Users } from "lucide-react";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { teacherStudent, teacherInvite, user } from "@/lib/db/schema";
import { EmptyState } from "@/components/dashboard/empty-state";
import { InviteLinkBlock } from "@/components/roster/invite-link-block";
import { StudentCard } from "@/components/roster/student-card";

export default async function StudentsPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    redirect("/login");
  }

  // Query roster: join teacherStudent with user to get student profile data
  const roster = await db
    .select({
      studentId: teacherStudent.studentId,
      name: user.name,
      email: user.email,
      image: user.image,
    })
    .from(teacherStudent)
    .innerJoin(user, eq(teacherStudent.studentId, user.id))
    .where(eq(teacherStudent.teacherId, session.user.id))
    .orderBy(desc(teacherStudent.createdAt));

  // Query active invite (not expired)
  const [activeInvite] = await db
    .select()
    .from(teacherInvite)
    .where(
      and(
        eq(teacherInvite.teacherId, session.user.id),
        gt(teacherInvite.expiresAt, new Date())
      )
    )
    .limit(1);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  return (
    <div>
      <h1 className="text-xl font-semibold text-foreground mb-6">Students</h1>

      <InviteLinkBlock
        code={activeInvite?.code ?? null}
        expiresAt={activeInvite?.expiresAt ?? null}
        appUrl={appUrl}
      />

      {roster.length === 0 ? (
        <EmptyState
          icon={Users}
          heading="No students yet"
          body="Share the invite link above to add your first student."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roster.map((student) => (
            <StudentCard
              key={student.studentId}
              studentId={student.studentId}
              name={student.name}
              email={student.email}
              image={student.image}
            />
          ))}
        </div>
      )}
    </div>
  );
}
