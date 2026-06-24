import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { session } from "@/lib/db/schema";
import { max } from "drizzle-orm";
import { UserTable } from "@/components/admin/user-table";
import { Pagination } from "@/components/admin/pagination";
import { EmptyState } from "@/components/dashboard/empty-state";

const PAGE_SIZE = 20;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const s = await auth.api.getSession({ headers: await headers() });

  if (!s?.user || (s.user.role as string) !== "admin") {
    redirect("/login");
  }

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10));
  const offset = (page - 1) * PAGE_SIZE;

  const { users, total } = await auth.api.listUsers({
    query: {
      limit: PAGE_SIZE,
      offset,
      sortBy: "createdAt",
      sortDirection: "desc",
    },
    headers: await headers(),
  });
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Last-active: max(session.createdAt) per userId — T-09-07: bounded by GROUP BY on indexed column
  const lastActiveRows = await db
    .select({ userId: session.userId, lastActive: max(session.createdAt) })
    .from(session)
    .groupBy(session.userId);

  const lastActiveMap: Record<string, string | null> = Object.fromEntries(
    lastActiveRows.map((r) => [
      r.userId,
      r.lastActive ? r.lastActive.toISOString() : null,
    ])
  );

  return (
    <div>
      <h1 className="text-xl font-semibold text-foreground mb-6">Users</h1>
      {users.length === 0 ? (
        <EmptyState
          icon={Users}
          heading="No users yet"
          body="User accounts will appear here once people sign up."
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-border">
            <UserTable users={users} lastActiveMap={lastActiveMap} />
          </div>
          <Pagination page={page} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
