import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { redeemJoinCodeAction } from "@/app/dashboard/students/actions";
import { JoinCodeForm } from "@/components/roster/join-code-form";

export default async function DashboardJoinPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; error?: string }>;
}) {
  const { code, error: urlError } = await searchParams;

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "student") {
    redirect("/dashboard");
  }

  // Auto-redeem when code arrives via invite link redirect
  if (code) {
    const result = await redeemJoinCodeAction(code);
    if (!("error" in result)) {
      redirect("/dashboard");
    }
    // On error, fall through to show the form with the error message
    redirect(`/dashboard/join?error=${encodeURIComponent(result.error)}`);
  }

  return (
    <div className="max-w-sm mx-auto mt-8 flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Join a Teacher</h1>
      <p className="text-sm text-muted-foreground">
        Enter the 6-character code your teacher shared with you.
      </p>
      {urlError && (
        <p className="text-sm text-destructive" role="alert">
          {urlError}
        </p>
      )}
      <JoinCodeForm initialCode="" />
    </div>
  );
}
