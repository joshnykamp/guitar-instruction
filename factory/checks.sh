#!/usr/bin/env bash
# The repo's checks. Exit 0 only when the branch is fit to review.
#
# The gate runs this script from the main checkout with the job's worktree as
# the working directory. Keep it fast, deterministic and non-interactive: no
# watch modes, no prompts, nothing that rewrites files.
#
# Lint (biome lint .) is not run yet: biome.json uses the Biome 1.9 schema and
# fails to load under the installed Biome 2.x. Add it back once migrated.
set -euo pipefail

# The build evaluates server modules that read these at import time. It never
# connects to them, so placeholders are enough when no .env is present.
export DATABASE_URL="${DATABASE_URL:-postgresql://ci:ci@localhost:5432/ci}"
export NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}"
export RESEND_API_KEY="${RESEND_API_KEY:-re_placeholder}"
export BETTER_AUTH_SECRET="${BETTER_AUTH_SECRET:-factory-checks-placeholder-secret-0000}"

npm ci --prefer-offline --no-audit --no-fund
npx tsc --noEmit
npx vitest run
npx next build
