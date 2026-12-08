export type ThreadAccess = "post" | "read" | "none";

// Who may see or post on an assignment's question thread.
// Students post on their own assignment; the owning teacher reads it.
export function getThreadAccess(
  viewer: { id: string; role?: string | null } | null,
  assignment: { studentId: string; teacherId: string }
): ThreadAccess {
  if (!viewer) return "none";
  if (viewer.role === "student" && viewer.id === assignment.studentId) {
    return "post";
  }
  if (viewer.role === "teacher" && viewer.id === assignment.teacherId) {
    return "read";
  }
  return "none";
}
