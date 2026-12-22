import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { getEffectiveRole } from "@/lib/view-as";
import { LessonBuilder } from "@/components/lessons/lesson-builder";

export default async function NewLessonPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user || (await getEffectiveRole(session.user)) !== "teacher") {
    redirect("/login");
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-6">
        New lesson
      </h1>
      <LessonBuilder />
    </div>
  );
}
