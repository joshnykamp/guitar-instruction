import { cookies } from "next/headers";
import { isEnabled } from "@/lib/flags";

// Server only. Holds the mode an admin picked with the Teacher / Student toggle.
export const VIEW_AS_COOKIE = "admin-view-as";

export type ViewAsMode = "teacher" | "student";

type ViewAsUser = { id: string; role?: string | null };

// The role the dashboard acts on. Only an admin with the flag on gets a mode;
// everyone else gets their real role and their cookie is never read.
export async function getEffectiveRole(
  user: ViewAsUser
): Promise<string | null | undefined> {
  if (user.role !== "admin" || !(await isEnabled("admin-view-as", user))) {
    return user.role;
  }
  const cookieStore = await cookies();
  return cookieStore.get(VIEW_AS_COOKIE)?.value === "student" ? "student" : "teacher";
}
