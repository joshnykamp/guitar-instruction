import { clearCache, setPolyfills } from "@growthbook/growthbook";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const teacher = { id: "t1", role: "teacher" };
const student = { id: "s1", role: "student" };

async function loadIsEnabled() {
  const { isEnabled } = await import("@/lib/flags");
  // The registry's keys change over time, so test with a made-up one.
  return (user: typeof teacher) => isEnabled("test-flag" as never, user);
}

// The SDK keeps its own reference to fetch, so stubbing the global has no effect.
function stubFetch(implementation: () => Promise<Response>) {
  const fetch = vi.fn(implementation);
  setPolyfills({ fetch });
  return fetch;
}

let testNumber = 0;

beforeEach(async () => {
  vi.resetModules();
  await clearCache();
  vi.stubEnv("FLAGS_ON", "");
  // A key per test, so a request left hanging by one test isn't reused by the next.
  vi.stubEnv("GROWTHBOOK_CLIENT_KEY", `sdk-test-${testNumber++}`);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isEnabled", () => {
  it("is off without a GrowthBook key", async () => {
    vi.stubEnv("GROWTHBOOK_CLIENT_KEY", "");
    const isEnabled = await loadIsEnabled();
    expect(await isEnabled(teacher)).toBe(false);
  });

  it("is on for keys listed in FLAGS_ON", async () => {
    vi.stubEnv("GROWTHBOOK_CLIENT_KEY", "");
    vi.stubEnv("FLAGS_ON", "other, test-flag");
    const isEnabled = await loadIsEnabled();
    expect(await isEnabled(teacher)).toBe(true);
  });

  it("follows GrowthBook targeting by role", async () => {
    const fetch = stubFetch(async () =>
      Response.json({
        features: {
          "test-flag": {
            defaultValue: false,
            rules: [{ condition: { role: "teacher" }, force: true }],
          },
        },
      }),
    );
    const isEnabled = await loadIsEnabled();
    expect(await isEnabled(teacher)).toBe(true);
    expect(await isEnabled(student)).toBe(false);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("is off when GrowthBook can't be reached", async () => {
    const fetch = stubFetch(() => Promise.reject(new Error("offline")));
    const isEnabled = await loadIsEnabled();
    expect(await isEnabled(teacher)).toBe(false);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("is off when GrowthBook doesn't answer in time", async () => {
    const fetch = stubFetch(() => new Promise(() => {}));
    const isEnabled = await loadIsEnabled();
    expect(await isEnabled(teacher)).toBe(false);
    expect(fetch).toHaveBeenCalledOnce();
  });
});
