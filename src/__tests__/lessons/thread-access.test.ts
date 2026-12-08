import { describe, it, expect } from "vitest";
import { getThreadAccess } from "@/lib/conversation";

const row = { studentId: "student-1", teacherId: "teacher-1" };

describe("getThreadAccess", () => {
  it("gives the assigned student post access", () => {
    expect(getThreadAccess({ id: "student-1", role: "student" }, row)).toBe("post");
  });

  it("gives the owning teacher read access", () => {
    expect(getThreadAccess({ id: "teacher-1", role: "teacher" }, row)).toBe("read");
  });

  it("gives another student no access", () => {
    expect(getThreadAccess({ id: "student-2", role: "student" }, row)).toBe("none");
  });

  it("gives another teacher no access", () => {
    expect(getThreadAccess({ id: "teacher-2", role: "teacher" }, row)).toBe("none");
  });

  it("gives a null viewer no access", () => {
    expect(getThreadAccess(null, row)).toBe("none");
  });

  it("gives a matching id with the wrong role no access", () => {
    expect(getThreadAccess({ id: "student-1", role: "teacher" }, row)).toBe("none");
    expect(getThreadAccess({ id: "teacher-1", role: "student" }, row)).toBe("none");
  });

  it("gives a null role no access", () => {
    expect(getThreadAccess({ id: "student-1", role: null }, row)).toBe("none");
  });
});
