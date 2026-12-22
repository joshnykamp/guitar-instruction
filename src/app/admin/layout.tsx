import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isEnabled } from "@/lib/flags";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  // T-09-05: unauthenticated users must go to login
  if (!session) {
    redirect("/login");
  }

  // T-09-05: only admin role can access /admin — non-admins go to dashboard
  if ((session.user.role as string) !== "admin") {
    redirect("/dashboard");
  }

  const userName = session.user.name ?? "User";
  const userImage = session.user.image ?? null;
  const showViewAsToggle = await isEnabled("admin-view-as", session.user);

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop sidebar */}
      <AdminSidebar
        userName={userName}
        userImage={userImage}
        showViewAsToggle={showViewAsToggle}
      />

      {/* Mobile nav header */}
      <AdminMobileNav
        userName={userName}
        userImage={userImage}
        showViewAsToggle={showViewAsToggle}
      />

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* On mobile, offset below fixed header */}
        <div className="md:hidden h-14" />
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
