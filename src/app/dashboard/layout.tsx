import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Sidebar } from "@/components/dashboard/sidebar";
import { MobileNav } from "@/components/dashboard/mobile-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  // T-05-01: unauthenticated users must go to login
  if (!session) {
    redirect("/login");
  }

  // T-05-01: OAuth users who abandoned role selection must complete it
  if (session.user.role === null || session.user.role === undefined) {
    redirect("/auth/role-select");
  }

  const role = session.user.role as string;
  const userName = session.user.name ?? "User";
  const userImage = session.user.image ?? null;

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop sidebar */}
      <Sidebar role={role} userName={userName} userImage={userImage} />

      {/* Mobile nav header */}
      <MobileNav role={role} userName={userName} userImage={userImage} />

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* On mobile, offset below fixed header */}
        <div className="md:hidden h-14" />
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
