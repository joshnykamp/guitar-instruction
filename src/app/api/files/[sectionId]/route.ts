import { headers } from "next/headers";
import { eq, and } from "drizzle-orm";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { db } from "@/lib/db";
import { lessonSection, lesson, assignment } from "@/lib/db/schema";

// GET /api/files/[sectionId]
// Proxies a Guitar Pro file download through an authenticated route.
// Verifies the requesting user is the lesson's teacher or a student with an assignment (CR-05).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sectionId: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { sectionId } = await params;

  // Fetch the section to get lessonId and fileUrl
  const [sectionRow] = await db
    .select({
      lessonId: lessonSection.lessonId,
      fileUrl: lessonSection.fileUrl,
      fileName: lessonSection.fileName,
    })
    .from(lessonSection)
    .where(eq(lessonSection.id, sectionId))
    .limit(1);

  if (!sectionRow?.fileUrl) {
    return new NextResponse("Not found", { status: 404 });
  }

  const userId = session.user.id;
  const role = session.user.role as string;

  // Check authorization: teacher who owns the lesson OR student assigned to it
  let authorized = false;

  if ((await getEffectiveRole(session.user)) === "teacher") {
    const [lessonRow] = await db
      .select({ id: lesson.id })
      .from(lesson)
      .where(
        and(eq(lesson.id, sectionRow.lessonId), eq(lesson.teacherId, userId))
      )
      .limit(1);
    authorized = !!lessonRow;
  } else if (role === "student") {
    const [assignmentRow] = await db
      .select({ id: assignment.id })
      .from(assignment)
      .where(
        and(
          eq(assignment.lessonId, sectionRow.lessonId),
          eq(assignment.studentId, userId)
        )
      )
      .limit(1);
    authorized = !!assignmentRow;
  }

  if (!authorized) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // Proxy the file from UploadThing CDN
  const upstream = await fetch(sectionRow.fileUrl);
  if (!upstream.ok) {
    return new NextResponse("File not available", { status: 502 });
  }

  const contentType =
    upstream.headers.get("content-type") ?? "application/octet-stream";
  const disposition = sectionRow.fileName
    ? `attachment; filename="${encodeURIComponent(sectionRow.fileName)}"`
    : "attachment";

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": disposition,
    },
  });
}
