import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

// Only load .env.local if DATABASE_URL isn't already set (e.g. by dotenv-cli)
if (!process.env.DATABASE_URL) {
  config({ path: ".env.local" });
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
