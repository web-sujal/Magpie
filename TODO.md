# Magpie: plan

**Status (2026-12-12):** steps 1–11 built. Live at https://magpie.websujal.com (Vercel, deploys from `master`). Sync tested on two emulated devices against local Supabase (94 unit, 8 contract, 20 DB, 4 browser tests). Next: checkpoint 2, the first real sign-in.

## Start here next time
- [x] Design 9 accepted, name Someday kept.
- [ ] Build from step 1 below. The user plans to start on the weekend of 12 December 2026. No more design rounds first: use the app, then adjust.
- Port the behaviour and look of design 9, not its code. It is one big throwaway file.
- Not tested yet on real devices: Android install, swipe, long-press drag, back button, keyboard over the composer; Safari glass fallback. All of these pass in emulated Chrome.

## Stack
Changed on 2026-12-11 at the user's request: Next.js instead of Vite. Full plan in `docs/ARCHITECTURE.md` (visual: `docs/architecture.html`), tests in `docs/TESTING.md`.
- Next.js (App Router) + TypeScript, installable PWA. Client-rendered only (no SSR); the server is just our API.
- Device first: IndexedDB (Dexie). Sync in the background through our own `/api/sync/*`.
- Server behind `AuthPort` and `StorePort`: Supabase free tier now, own Postgres or server later by writing one adapter.
- Hosting: Vercel Hobby.

## Build order
1. [x] `git init`, project setup, design tokens, fonts, light and dark (2026-12-12).
2. [x] `domain/` rules and the device data layer with undo, tests first (2026-12-12).
3. [x] Days: add, edit, complete, delete, headings, 1/3/5 views, date navigation.
4. [x] Keyboard selection, vim keys, moving tasks with Shift, command menu, shortcuts dialog.
5. [x] Someday: tabs, lists, resizing, full-size mode.
6. [x] Drag and drop: mouse, then long-press on touch.
7. [x] Details panel (resources, position setting, Markdown notes with unsafe HTML removed), then repeating tasks.
8. [x] Rollover, including a kind way back after days away: offer to move the old pile to Someday instead of dumping it all on today.
9. [x] Phone layout, dock with glass and fallback, Settings, install, offline. Test on the real phone.
10. [x] Supabase adapters, `/api/sync`, sign-in, contract tests. Database part done 2026-12-12.
11. [x] Export to a file, so the data is never stuck.

Use it daily for a few weeks before adding anything else.

## Checkpoint 2 (before real data)
- [x] Auth URLs pushed (`site_url` = magpie.websujal.com).
- [ ] First sign-in on the laptop, then the phone (Settings → Account).
- Sign-ups stay on (user's call, 2026-12-12). Each account only ever sees its own rows.
- Browser tests 3 (offline then reconnect) and 5 (two devices) were checked by hand against local Supabase, not yet in `e2e/`.

## Decided while building
Judgement calls made without asking (2026-12-12). Change any of them by saying so.
- "Been away" means 4 or more days since the app was last opened (`AWAY_DAYS`).
- Repeats: past days show only stored rows; projections start today. A missed repeat is kept (and rolls over) only when today has no occurrence of its own, and only the latest one.
- A heading rolls over only if it still owns open tasks.
- A projected occurrence that gets touched is placed after the day's open tasks.
- An occurrence moved into Someday keeps its series link, so it is not regenerated on its old day; Someday shows no repeat for it.
- Shift+H/L puts the task at the end of the target day's open tasks.
- `settings` is one row per key (theme, dock, …) instead of one JSON blob.
- Limits: task 500 chars, notes 20k, step 300, 50 steps, 20 links, list name 60, tab name 40.
- Next.js 16 renders the app in the browser only through `use(browser())` in the `(app)` layout.
- "Start fresh" after days away moves the old pile into a Someday list called "Later" (made in the first tab if missing).
- Offline: a hand-written `public/sw.js` (4 caching rules) instead of Serwist. Registered in production builds only.
- App icon: the empty-day star blob in white on Magpie red. Easy to swap.
- Phone toolbar for a selected task: Done, Tomorrow, Move, Details, Delete, ✕.
- Phone composer chip offers Today, Tomorrow, the day you are on, and every Someday list.
- Link icons are a coloured first letter (site colour for well-known sites). No requests go to the site or an icon service.
- Tapping a selected task again edits it only on touch screens; on desktop, click selects and Enter or double-click edits.
- Prettier formats the code (`pnpm format`), with the Tailwind class sorter.
- Sign-in is optional and lives in Settings → Account. The app works fully signed out; signing in uploads what is already on the device.
- The starting tab, Brain dump and Later have fixed ids, and a signed-in new device makes them only after its first pull, so two devices never make two of each.
- The server refusing a change (bad data) drops it from the outbox with a console warning, so one bad row cannot block the rest.
- Sign-out pushes first; if that fails it stays signed in and says why. Then it wipes the device copy.
- "Download everything" exports the device copy (works offline). `/api/export` exports the server copy.

## Reminders (built 2026-12-22)
- How it works: `docs/ARCHITECTURE.md`, "Reminders". Needs three values in Vercel (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `REMINDER_SECRET`) and two in Supabase Vault (`reminder_secret`, `reminder_url`). Without them everything else works and Settings says this browser can't show reminders.
- Tested with real Chrome and Google's push service against local Supabase. Still to try on the real phone.
- `web-push` was added with the user's OK (2026-12-22).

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

## Next to talk about
- Changes from another open device can take up to a minute. Left as it is for now (user's call, 2026-12-22).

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
