"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  banned?: boolean | null;
  image?: string | null;
}

interface UserTableProps {
  users: UserRow[];
  lastActiveMap: Record<string, string | null>;
}

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getRoleBadge(role: string | null | undefined) {
  switch (role) {
    case "admin":
      return <Badge variant="default">{role}</Badge>;
    case "teacher":
      return <Badge variant="secondary">{role}</Badge>;
    case "student":
      return <Badge variant="outline">{role}</Badge>;
    default:
      return <Badge variant="outline">{role ?? "—"}</Badge>;
  }
}

export function UserTable({ users, lastActiveMap }: UserTableProps) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/50">
          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
            Name
          </th>
          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
            Email
          </th>
          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
            Role
          </th>
          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
            Status
          </th>
          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
            Last Active
          </th>
          <th className="px-4 py-3 text-left font-medium text-muted-foreground">
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => {
          const lastActive = lastActiveMap[u.id];
          return (
            <tr
              key={u.id}
              className="border-b border-border last:border-0"
              data-user-id={u.id}
            >
              <td className="px-4 py-3 text-foreground font-medium">
                {u.name}
              </td>
              <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
              <td className="px-4 py-3">{getRoleBadge(u.role)}</td>
              <td className="px-4 py-3">
                {u.banned ? (
                  <Badge variant="destructive">Banned</Badge>
                ) : (
                  <span className="text-sm text-muted-foreground">Active</span>
                )}
              </td>
              <td className="px-4 py-3 text-muted-foreground text-sm">
                {lastActive ? formatDate(lastActive) : "Never"}
              </td>
              <td className="px-4 py-3">
                <Button variant="outline" size="sm">
                  Edit user
                </Button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
