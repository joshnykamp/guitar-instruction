import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { BookOpen, Library, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { EmptyState } from "@/components/dashboard/empty-state";

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role as string;
  const fullName = session.user.name ?? "there";
  const firstName = fullName.split(" ")[0];
  const timeOfDay = getTimeGreeting();

  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">
        Good {timeOfDay}, {firstName}
      </h1>

      {role === "teacher" ? (
        <>
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-foreground">
              Your Students
            </h2>
            <div className="mt-4">
              <EmptyState
                icon={Users}
                heading="No students yet"
                body="Your roster will appear here once students connect with you."
              />
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-foreground">
              Your Lessons
            </h2>
            <div className="mt-4">
              <EmptyState
                icon={BookOpen}
                heading="No lessons yet"
                body="Create your first lesson to get started."
              />
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-foreground">
              Assigned Lessons
            </h2>
            <div className="mt-4">
              <EmptyState
                icon={BookOpen}
                heading="No lessons assigned yet"
                body="Lessons your teacher assigns will appear here."
              />
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-semibold text-foreground">
              Practice Tools
            </h2>
            <div className="mt-4">
              <EmptyState
                icon={Library}
                heading="Practice tools coming soon"
                body="Chord change timer and fretboard explorer will be available here."
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
