# Magpie: plan

**Status (2026-12-12):** design locked, architecture agreed (`docs/`). Database live on Supabase project `zpzrrkdfziudapdujfka` (20 DB tests pass). Step 1 done: Next.js 16 scaffold, tokens, fonts, theme, Vitest, lint layer rules. Next: step 2.

## Start here next time
- [x] Design 9 accepted, name Someday kept.
- [ ] Build from step 1 below. The user plans to start on the weekend of 12 December 2026. No more design rounds first: use the app, then adjust.
- Port the behaviour and look of design 9, not its code. It is one big throwaway file.
- Not tested yet: a real phone, real Safari, swiping.

## Stack
Changed on 2026-12-11 at the user's request: Next.js instead of Vite. Full plan in `docs/ARCHITECTURE.md` (visual: `docs/architecture.html`), tests in `docs/TESTING.md`.
- Next.js (App Router) + TypeScript, installable PWA. Client-rendered only (no SSR); the server is just our API.
- Device first: IndexedDB (Dexie). Sync in the background through our own `/api/sync/*`.
- Server behind `AuthPort` and `StorePort`: Supabase free tier now, own Postgres or server later by writing one adapter.
- Hosting: Vercel Hobby.

## Build order
1. [x] `git init`, project setup, design tokens, fonts, light and dark (2026-12-12).
2. [ ] `domain/` rules and the device data layer with undo, tests first (see `docs/TESTING.md`).
3. [ ] Days: add, edit, complete, delete, headings, 1/3/5 views, date navigation.
4. [ ] Keyboard selection, vim keys, moving tasks with Shift, command menu, shortcuts dialog.
5. [ ] Someday: tabs, lists, resizing, full-size mode.
6. [ ] Drag and drop: mouse, then long-press on touch.
7. [ ] Details panel (resources, position setting, Markdown notes with unsafe HTML removed), then repeating tasks.
8. [ ] Rollover, including a kind way back after days away: offer to move the old pile to Someday instead of dumping it all on today.
9. [ ] Phone layout, dock with glass and fallback, Settings, install, offline. Test on the real phone.
10. [ ] Supabase adapters, `/api/sync`, sign-in, contract tests. Turn off public sign-ups (`enable_signup` in `supabase/config.jsonc`, then `supabase config push`) after the first sign-in. Database part done 2026-12-12.
    - Free tier blocks custom email templates on Supabase's built-in mailer, so the 6-digit code email needs custom SMTP; `supabase/templates/code.html` is ready and commented out in the config.
11. [ ] Export to a file, so the data is never stuck.

Use it daily for a few weeks before adding anything else.

## Technical notes
- Name the date column `scheduled_on`. `current_date` is a PostgreSQL keyword meaning today.
- Store dates as plain `YYYY-MM-DD`, not timestamps.
- Use sortable position keys rather than 0, 1, 2, so moving a task changes one row and two devices clash less. TeuxDeux's order changed after a reload; ours must not.
- Create ids on the device, and mark deletions instead of removing rows, so offline changes can sync.
- Rollover must be safe to run twice and on two devices at once.
- A deleted or moved repeat must not come back when later ones are generated. The mock just creates 180 days of copies; do not copy that.

## Settled on 2026-12-10 (suggested by Claude, no objection)
- Moving one repeat to another day moves only that one, and it stays part of the series.
- Two devices editing the same task offline: the latest change to each field wins.
- Sign-in by emailed code, no password.

## Later, maybe
- Definitely coming, not now: habits, relationships (People) and movies. Each is a dock item, off by default. Their pages still need designing.
- Habits first: a small row to tick beside today, no streaks.
- Then relationships: a person, a few notes, and "catch up every few weeks" that adds a task.
- Timer as a key on a task, not a module. Progress tracker skipped.
- Skipped from TeuxDeux: workspaces, billing, email digest, holiday calendars, Pomodoro.

## Housekeeping
- `mocks/design-1.html` to `design-4.html` and `design-7.html` can be deleted once nobody needs them. Keep `design-8.html` and `design-9.html`.
- A throwaway TeuxDeux trial account still holds our test tasks. It can be left to expire.
- The folder is still called `teuxdeux-clone`.
