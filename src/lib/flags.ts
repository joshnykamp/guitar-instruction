import { GrowthBookClient } from "@growthbook/growthbook";

// One entry per feature (story), not per issue or PR. Every PR that builds part
// of the feature shares its flag. Keys match the feature key in GrowthBook.
// Deleting an entry makes TypeScript flag every place that still uses it.
export const flags = {
  "admin-view-as": "Admins switch the dashboard between Teacher and Student mode",
  "lesson-qa": "Students ask questions on an assigned lesson",
} as const satisfies Record<string, string>;

export type FlagKey = keyof typeof flags;

type FlagUser = { id: string; role?: string | null };

const clientKey = process.env.GROWTHBOOK_CLIENT_KEY;

const growthbook = new GrowthBookClient({
  clientKey,
  apiHost: process.env.GROWTHBOOK_API_HOST ?? "https://cdn.growthbook.io",
});

// FLAGS_ON="lesson-qa,other-flag" turns flags on without GrowthBook, for local
// dev, tests and factory agents. Don't set it in production.
const forcedOn = (process.env.FLAGS_ON ?? "").split(",").map((key) => key.trim());

// Server only. A flag is off when GrowthBook has no key, no such feature, or
// can't be reached before anything was cached.
export async function isEnabled(key: FlagKey, user: FlagUser): Promise<boolean> {
  if (forcedOn.includes(key)) return true;
  if (!clientKey) return false;
  // The SDK caches the payload and refetches it in the background once a minute.
  await growthbook.init({ timeout: 1000, streaming: false });
  return growthbook.isOn(key, { attributes: { id: user.id, role: user.role } });
}
