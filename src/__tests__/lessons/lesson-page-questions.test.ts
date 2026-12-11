import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  isEnabled: vi.fn(),
  from: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  notFound: vi.fn(),
  useRouter: () => ({}),
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("@/lib/flags", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/db", () => ({ db: { select: () => ({ from: mocks.from }) } }));

import LessonDetailPage from "@/app/dashboard/lessons/[id]/page";
import { assignment, conversationMessage, lesson } from "@/lib/db/schema";

const date = new Date("2026-01-01T12:00:00Z");

// Rows returned for each table the page selects from
const rows = new Map<unknown, unknown[]>([
  [lesson, [{ id: "l1", title: "Barre chords", teacherId: "t1", createdAt: date }]],
  [
    assignment,
    [
      { id: "a1", assignmentId: "a1", studentName: "Sam", assignedAt: date },
      { id: "a2", assignmentId: "a2", studentName: "Alex", assignedAt: date },
    ],
  ],
  [
    conversationMessage,
    [
      {
        id: "m1",
        assignmentId: "a1",
        authorName: "Sam",
        content: "How do I mute the low E?",
        createdAt: date,
      },
    ],
  ],
]);

// Stands in for a Drizzle query: every step returns the same awaitable
function query(result: unknown[]) {
  const steps = ["innerJoin", "leftJoin", "where", "orderBy", "limit"];
  const promise = Promise.resolve(result);
  return Object.assign(
    promise,
    Object.fromEntries(steps.map((step) => [step, () => promise]))
  );
}

async function renderPage(user: { id: string; role: string }) {
  mocks.getSession.mockResolvedValue({ user });
  const page = await LessonDetailPage({
    params: Promise.resolve({ id: "l1" }),
  });
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client: new QueryClient() }, page)
  );
}

const student = { id: "s1", role: "student" };
const teacher = { id: "t1", role: "teacher" };

beforeEach(() => {
  mocks.from.mockReset();
  mocks.from.mockImplementation((table) => query(rows.get(table) ?? []));
});

describe("lesson page with lesson-qa off", () => {
  it.each([
    ["student", student],
    ["teacher", teacher],
  ])("shows and queries no questions for a %s", async (_role, user) => {
    mocks.isEnabled.mockResolvedValue(false);
    const html = await renderPage(user);

    expect(html).toContain("Barre chords");
    expect(html).not.toMatch(/question/i);
    expect(mocks.from).not.toHaveBeenCalledWith(conversationMessage);
  });
});

describe("lesson page with lesson-qa on", () => {
  beforeEach(() => {
    mocks.isEnabled.mockResolvedValue(true);
  });

  it("shows a student their thread and the form", async () => {
    const html = await renderPage(student);
    expect(html).toContain("How do I mute the low E?");
    expect(html).toContain("Ask question");
  });

  it("shows a teacher each student's own thread without the form", async () => {
    const html = await renderPage(teacher);
    const [samRow, alexRow] = html.split("Alex");
    expect(samRow).toContain("How do I mute the low E?");
    expect(alexRow).toContain("No questions yet.");
    expect(alexRow).not.toContain("How do I mute the low E?");
    expect(html).not.toContain("Ask question");
  });
});
