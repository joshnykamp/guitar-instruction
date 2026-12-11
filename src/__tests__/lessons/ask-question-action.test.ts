import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  isEnabled: vi.fn(),
  select: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("@/lib/flags", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/db", () => ({
  db: { select: mocks.select, insert: mocks.insert },
}));

import { askQuestionAction } from "@/app/dashboard/lessons/actions";
import { conversationMessage } from "@/lib/db/schema";

const student = { id: "s1", role: "student" };
const row = { id: "a1", lessonId: "l1", studentId: "s1", teacherId: "t1" };
const question = { assignmentId: "a1", content: "  How do I mute the low E?  " };

function signIn(user: { id: string; role: string } | null) {
  mocks.getSession.mockResolvedValue(user && { user });
}

function stubAssignments(rows: (typeof row)[]) {
  mocks.select.mockReturnValue({
    from: () => ({ where: () => ({ limit: async () => rows }) }),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.insert.mockReturnValue({ values: mocks.values });
  signIn(student);
  stubAssignments([row]);
});

describe("askQuestionAction with lesson-qa off", () => {
  it("refuses the assigned student without touching the database", async () => {
    mocks.isEnabled.mockResolvedValue(false);

    expect(await askQuestionAction(question)).toEqual({
      error: "Questions aren't available.",
    });
    expect(mocks.isEnabled).toHaveBeenCalledWith("lesson-qa", student);
    expect(mocks.select).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});

describe("askQuestionAction with lesson-qa on", () => {
  beforeEach(() => {
    mocks.isEnabled.mockResolvedValue(true);
  });

  it("posts the assigned student's question", async () => {
    const result = await askQuestionAction({
      ...question,
      type: "youtube",
      authorId: "t1",
    });

    expect(result).toEqual({ success: true });
    expect(mocks.insert).toHaveBeenCalledWith(conversationMessage);
    expect(mocks.values).toHaveBeenCalledWith({
      id: expect.any(String),
      assignmentId: "a1",
      authorId: "s1",
      type: "text",
      content: "How do I mute the low E?",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard/lessons/l1");
  });

  it("rejects signed-out users", async () => {
    signIn(null);
    expect(await askQuestionAction(question)).toEqual({
      error: "Not authenticated.",
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it.each([
    ["another student", { id: "s2", role: "student" }],
    ["the owning teacher", { id: "t1", role: "teacher" }],
  ])("rejects %s", async (_name, user) => {
    signIn(user);
    expect(await askQuestionAction(question)).toEqual({
      error: "Assignment not found.",
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("rejects a missing assignment", async () => {
    stubAssignments([]);
    expect(await askQuestionAction(question)).toEqual({
      error: "Assignment not found.",
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("rejects an empty question", async () => {
    expect(
      await askQuestionAction({ assignmentId: "a1", content: "  " })
    ).toEqual({ error: "Question can't be empty." });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
