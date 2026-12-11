#!/usr/bin/env bash
# Runs a command with the local Supabase stack's URL and keys (local demo keys, never the real project's).
set -euo pipefail
env_out="$(pnpm exec supabase status -o env 2>/dev/null)" || { echo "Local Supabase is not running: pnpm db:start" >&2; exit 1; }
get() { printf '%s\n' "$env_out" | sed -n "s/^$1=\"\{0,1\}\([^\"]*\)\"\{0,1\}$/\1/p"; }
export SUPABASE_TEST_URL="$(get API_URL)"
export SUPABASE_TEST_ANON_KEY="$(get ANON_KEY)"
export SUPABASE_TEST_SERVICE_KEY="$(get SERVICE_ROLE_KEY)"
exec "$@"
