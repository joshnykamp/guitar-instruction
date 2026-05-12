import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { JoinCodeForm } from "@/components/roster/join-code-form";

export default async function DashboardJoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "student") {
    redirect("/dashboard");
  }

  return (
    <div className="max-w-sm mx-auto mt-8 flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Join a Teacher</h1>
      <p className="text-sm text-muted-foreground">
        Enter the 6-character code your teacher shared with you.
      </p>
      <JoinCodeForm initialCode={code ?? ""} />
    </div>
  );
}
