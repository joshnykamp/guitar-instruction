import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  isEnabled: vi.fn(),
  set: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ set: mocks.set }),
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("@/lib/flags", () => ({ isEnabled: mocks.isEnabled }));

import { setViewAsModeAction } from "@/app/dashboard/view-as-actions";

const admin = { id: "a1", role: "admin" };

function signIn(user: { id: string; role: string } | null) {
  mocks.getSession.mockResolvedValue(user && { user });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.isEnabled.mockResolvedValue(true);
});

describe("setViewAsModeAction", () => {
  it("rejects a request without a session", async () => {
    signIn(null);
    expect(await setViewAsModeAction("student")).toHaveProperty("error");
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it.each(["teacher", "student"])("rejects a %s", async (role) => {
    signIn({ id: "u1", role });
    expect(await setViewAsModeAction("student")).toHaveProperty("error");
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it("rejects an admin when the flag is off", async () => {
    signIn(admin);
    mocks.isEnabled.mockResolvedValue(false);
    expect(await setViewAsModeAction("student")).toHaveProperty("error");
    expect(mocks.isEnabled).toHaveBeenCalledWith("admin-view-as", admin);
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it("rejects an invalid mode", async () => {
    signIn(admin);
    expect(await setViewAsModeAction("admin")).toHaveProperty("error");
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it.each(["teacher", "student"])("sets an httpOnly cookie for %s mode", async (mode) => {
    signIn(admin);
    expect(await setViewAsModeAction(mode)).toEqual({ success: true });
    expect(mocks.set).toHaveBeenCalledWith(
      "admin-view-as",
      mode,
      expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/" })
    );
  });
});
