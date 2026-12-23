# Supabase

The database behind `StorePort` and `AuthPort`. How it all fits: `docs/ARCHITECTURE.md`.

- `migrations/`: plain Postgres, except the files ending in `_supabase.sql` (row-level security, the reminder timer, Vault).
- `tests/`: SQL tests for merging, access rules and reminders. `pnpm test:db`.
- `templates/code.html`: the sign-in email with the code.
- `config.jsonc`: local setup and the auth settings pushed to the live project.

Local: `pnpm db:start`, `pnpm db:stop`. Live: `pnpm exec supabase db push --remote` (add `--dry-run` to look first). It sometimes fails with a network error before doing anything; run it again.

Never commit `.temp/` or files with secrets.
