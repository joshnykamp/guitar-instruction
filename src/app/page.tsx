import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// Root page always redirects — authenticated to /dashboard, unauthenticated to /login
// This page never renders content (D-07)
export default async function RootPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session) {
    redirect("/dashboard");
  }

  redirect("/login");
}
