import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isEnabled: vi.fn(),
  cookie: undefined as string | undefined,
  get: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.get }),
}));
vi.mock("@/lib/flags", () => ({ isEnabled: mocks.isEnabled }));

import { getEffectiveRole } from "@/lib/view-as";

const admin = { id: "a1", role: "admin" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookie = undefined;
  mocks.get.mockImplementation(() =>
    mocks.cookie === undefined ? undefined : { value: mocks.cookie }
  );
});

describe("getEffectiveRole", () => {
  it.each([
    ["teacher", "student"],
    ["student", "teacher"],
  ])("keeps a %s's real role whatever the cookie says", async (role, cookie) => {
    mocks.isEnabled.mockResolvedValue(true);
    mocks.cookie = cookie;
    expect(await getEffectiveRole({ id: "u1", role })).toBe(role);
    expect(mocks.get).not.toHaveBeenCalled();
  });

  it("returns admin when the flag is off", async () => {
    mocks.isEnabled.mockResolvedValue(false);
    mocks.cookie = "student";
    expect(await getEffectiveRole(admin)).toBe("admin");
    expect(mocks.isEnabled).toHaveBeenCalledWith("admin-view-as", admin);
  });

  it.each([
    [undefined, "teacher"],
    ["student", "student"],
    ["teacher", "teacher"],
    ["admin", "teacher"],
  ])("with the flag on, cookie %s gives an admin %s", async (cookie, expected) => {
    mocks.isEnabled.mockResolvedValue(true);
    mocks.cookie = cookie;
    expect(await getEffectiveRole(admin)).toBe(expected);
  });
});
