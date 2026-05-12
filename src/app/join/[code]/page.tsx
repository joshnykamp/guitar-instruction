import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function JoinCodeRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/register?joinCode=${encodeURIComponent(code)}`);
  }

  redirect(`/dashboard/join?code=${encodeURIComponent(code)}`);
}
