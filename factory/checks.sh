#!/usr/bin/env bash
# The repo's checks. Exit 0 only when the branch is fit to review.
#
# The gate runs this script from the main checkout with the job's worktree as
# the working directory. Keep it fast, deterministic and non-interactive: no
# watch modes, no prompts, nothing that rewrites files.
set -euo pipefail

# The build evaluates server modules that read these at import time. It never
# connects to them, so placeholders are enough when no .env is present.
export DATABASE_URL="${DATABASE_URL:-postgresql://ci:ci@localhost:5432/ci}"
export NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}"
export RESEND_API_KEY="${RESEND_API_KEY:-re_placeholder}"
export BETTER_AUTH_SECRET="${BETTER_AUTH_SECRET:-factory-checks-placeholder-secret-0000}"

npm ci --prefer-offline --no-audit --no-fund
npx biome lint .
npx tsc --noEmit
npx vitest run

# Every schema change needs its migration: generating into a copy of drizzle/
# must find nothing to do. drizzle-kit exits 0 even on errors, so check its
# output. It only takes a relative --out.
mkdir -p node_modules/.cache
migrations=$(mktemp -d node_modules/.cache/migrations.XXXXXX)
cp -R drizzle/. "$migrations"
out=$(npx drizzle-kit generate --dialect postgresql \
  --schema ./src/lib/db/schema.ts --out "$migrations" </dev/null 2>&1)
rm -rf "$migrations"
if ! grep -q "No schema changes" <<<"$out"; then
  echo "$out" >&2
  echo "src/lib/db/schema.ts has changes without a migration: run npx drizzle-kit generate and commit drizzle/" >&2
  exit 1
fi

npx next build
