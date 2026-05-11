import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
          <h2 className="text-xl font-semibold text-center mb-4">Sign in</h2>
          <p className="text-sm text-muted-foreground text-center">
            Full login form coming soon.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
