import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <Card className="w-full max-w-[400px] mx-4">
        <CardHeader>
          <CardTitle className="text-center text-xl font-semibold">
            Guitar Instruction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <h2 className="text-xl font-semibold text-center mb-6">Create account</h2>
          <RegisterForm />
        </CardContent>
      </Card>
    </main>
  );
}
