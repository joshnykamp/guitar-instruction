import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-[400px] mx-4">
        <CardHeader>
          <CardTitle className="text-center text-xl font-semibold">
            Guitar Instruction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <h2 className="text-xl font-semibold text-center mb-6">Sign in</h2>
          {/* Suspense required because LoginForm uses useSearchParams */}
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
