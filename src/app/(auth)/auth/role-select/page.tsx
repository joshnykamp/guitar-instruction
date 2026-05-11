import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RoleSelectForm } from "@/components/auth/role-select-form";

export default async function RoleSelectPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  // T-04-03: No session → redirect to login
  if (!session) {
    redirect("/login");
  }

  // T-04-04: Role already set → skip gate, redirect to dashboard
  if (session.user.role !== null && session.user.role !== undefined) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-[400px] mx-4">
        <CardHeader>
          <CardTitle className="text-center text-xl font-semibold">
            Guitar Instruction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 mb-6">
            <h2 className="text-xl font-semibold text-center">One more thing</h2>
            <p className="text-sm text-muted-foreground text-center">
              How will you be using the app?
            </p>
          </div>
          <RoleSelectForm />
        </CardContent>
      </Card>
    </main>
  );
}
