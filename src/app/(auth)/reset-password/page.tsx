import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-[400px] mx-4">
        <CardHeader>
          <CardTitle className="text-center text-xl font-semibold">
            Guitar Instruction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <h2 className="text-xl font-semibold text-center mb-6">
            Set a new password
          </h2>
          <Suspense fallback={<div className="text-sm text-muted-foreground text-center">Loading...</div>}>
            <ResetPasswordForm />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
