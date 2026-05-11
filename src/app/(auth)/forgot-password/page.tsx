import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-[400px] mx-4">
        <CardHeader>
          <CardTitle className="text-center text-xl font-semibold">
            Guitar Instruction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <h2 className="text-xl font-semibold text-center mb-2">
            Reset your password
          </h2>
          <p className="text-sm text-muted-foreground text-center mb-6">
            Enter your email address and we&apos;ll send you a reset link.
          </p>
          <ForgotPasswordForm />
        </CardContent>
      </Card>
    </main>
  );
}
