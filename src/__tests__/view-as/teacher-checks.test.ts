import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  isEnabled: vi.fn(),
  cookie: undefined as string | undefined,
  // Each select() takes the next result from this queue; an empty queue finds no rows
  rows: [] as unknown[][],
  inserted: [] as Record<string, unknown>[],
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: () => (mocks.cookie === undefined ? undefined : { value: mocks.cookie }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("@/lib/flags", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/db", () => ({
  db: {
    select: () => ({ from: () => query(mocks.rows.shift() ?? []) }),
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        mocks.inserted.push(values);
        return query([]);
      },
    }),
    update: () => ({ set: () => query([]) }),
  },
}));

import NewLessonPage from "@/app/dashboard/lessons/new/page";
import LessonDetailPage from "@/app/dashboard/lessons/[id]/page";
import { createLessonAction } from "@/app/dashboard/lessons/actions";
import { generateInviteAction } from "@/app/dashboard/students/actions";
import { assignLessonAction } from "@/app/dashboard/assignments/actions";

// Stands in for a Drizzle query: every step returns the same awaitable
function query(result: unknown[]) {
  const steps = ["innerJoin", "leftJoin", "where", "orderBy", "limit", "onConflictDoNothing"];
  const chain: Record<string, unknown> = Object.assign(Promise.resolve(result));
  for (const step of steps) chain[step] = () => chain;
  return chain;
}

type Case = { name: string; role: string; flag: boolean; cookie?: string; allowed: boolean };

const cases: Case[] = [
  { name: "admin in Teacher mode with no cookie", role: "admin", flag: true, allowed: true },
  { name: "admin in Teacher mode", role: "admin", flag: true, cookie: "teacher", allowed: true },
  { name: "admin with the flag off", role: "admin", flag: false, cookie: "teacher", allowed: false },
  { name: "admin in Student mode", role: "admin", flag: true, cookie: "student", allowed: false },
  { name: "real teacher", role: "teacher", flag: false, allowed: true },
];

function signIn({ role, flag, cookie }: Case) {
  mocks.getSession.mockResolvedValue({ user: { id: "u1", role } });
  mocks.isEnabled.mockResolvedValue(flag);
  mocks.cookie = cookie;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rows = [];
  mocks.inserted = [];
});

describe.each(cases)("teacher checks for $name", (c) => {
  beforeEach(() => signIn(c));

  it(c.allowed ? "allows createLessonAction" : "blocks createLessonAction", async () => {
    const result = await createLessonAction({
      title: "Blues in A",
      sections: [{ type: "notes", content: "Shuffle feel" }],
    });
    if (c.allowed) {
      expect(result).toMatchObject({ success: true });
      expect(mocks.inserted[0]).toMatchObject({ teacherId: "u1" });
    } else {
      expect(result).toEqual({ error: "Unauthorized" });
      expect(mocks.inserted).toEqual([]);
    }
  });

  it(c.allowed ? "allows generateInviteAction" : "blocks generateInviteAction", async () => {
    const result = await generateInviteAction();
    if (c.allowed) {
      expect(result).toMatchObject({ success: true });
      expect(mocks.inserted[0]).toMatchObject({ teacherId: "u1" });
    } else {
      expect(result).toEqual({ error: "Unauthorized" });
    }
  });

  it(c.allowed ? "allows assignLessonAction" : "blocks assignLessonAction", async () => {
    mocks.rows = [[{ id: "l1", teacherId: "u1" }], [{ id: "r1" }]];
    const result = await assignLessonAction({ lessonId: "l1", studentId: "s1" });
    if (c.allowed) {
      expect(result).toEqual({ success: true });
      expect(mocks.inserted[0]).toMatchObject({ teacherId: "u1", studentId: "s1" });
    } else {
      expect(result).toEqual({ error: "Unauthorized" });
    }
  });

  it(c.allowed ? "opens the new lesson page" : "redirects from the new lesson page", async () => {
    if (c.allowed) {
      await expect(NewLessonPage()).resolves.toBeTruthy();
    } else {
      await expect(NewLessonPage()).rejects.toThrow("redirect:/login");
    }
  });
});

describe("lesson detail page for an admin", () => {
  const ownLesson = { id: "l1", teacherId: "u1", title: "Blues in A", createdAt: new Date() };
  const open = () => LessonDetailPage({ params: Promise.resolve({ id: "l1" }) });

  it("redirects to /dashboard in Student mode", async () => {
    signIn({ name: "", role: "admin", flag: true, cookie: "student", allowed: false });
    mocks.rows = [[ownLesson]];
    await expect(open()).rejects.toThrow("redirect:/dashboard");
  });

  it("redirects to /dashboard with the flag off", async () => {
    signIn({ name: "", role: "admin", flag: false, allowed: false });
    mocks.rows = [[ownLesson]];
    await expect(open()).rejects.toThrow("redirect:/dashboard");
  });

  it("shows the owner view in Teacher mode", async () => {
    signIn({ name: "", role: "admin", flag: true, cookie: "teacher", allowed: true });
    mocks.rows = [[ownLesson]];
    await expect(open()).resolves.toBeTruthy();
  });

  it("redirects in Teacher mode for another teacher's lesson", async () => {
    signIn({ name: "", role: "admin", flag: true, cookie: "teacher", allowed: true });
    mocks.rows = [[{ ...ownLesson, teacherId: "t2" }]];
    await expect(open()).rejects.toThrow("redirect:/dashboard");
  });
});
