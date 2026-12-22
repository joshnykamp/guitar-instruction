import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  isEnabled: vi.fn(),
  cookie: undefined as string | undefined,
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: () => (mocks.cookie === undefined ? undefined : { value: mocks.cookie }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({}),
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("@/lib/flags", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/db", () => ({ db: { select: () => ({ from: () => query() }) } }));

import DashboardPage from "@/app/dashboard/page";

// Stands in for a Drizzle query that finds no rows: every step returns the same awaitable
function query() {
  const steps = ["innerJoin", "leftJoin", "where", "orderBy", "limit"];
  const chain: Record<string, unknown> = Object.assign(Promise.resolve([]));
  for (const step of steps) chain[step] = () => chain;
  return chain;
}

async function renderPage() {
  mocks.getSession.mockResolvedValue({ user: { id: "a1", role: "admin", name: "Ada" } });
  return renderToStaticMarkup(await DashboardPage());
}

beforeEach(() => {
  mocks.cookie = undefined;
});

describe("dashboard home for an admin", () => {
  it("shows the student view in Student mode", async () => {
    mocks.isEnabled.mockResolvedValue(true);
    mocks.cookie = "student";
    const html = await renderPage();
    expect(html).toContain("Assigned Lessons");
    expect(html).not.toContain("Your Students");
  });

  it("shows the teacher view when no mode is picked", async () => {
    mocks.isEnabled.mockResolvedValue(true);
    const html = await renderPage();
    expect(html).toContain("Your Students");
    expect(html).toContain("Your Lessons");
    expect(html).not.toContain("Assigned Lessons");
  });

  it("shows the student view as today when the flag is off", async () => {
    mocks.isEnabled.mockResolvedValue(false);
    mocks.cookie = "teacher";
    const html = await renderPage();
    expect(html).toContain("Assigned Lessons");
    expect(html).not.toContain("Your Students");
  });
});
