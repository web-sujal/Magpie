# Magpie: plan

**Status (2026-12-23):** live at https://magpie.websujal.com (Vercel, deploys from `master`). Days, Someday, repeats, sync, reminders, sharing from other apps, the phone redesign and Check-in are all built and merged. No open pull requests.

## Start here next time
- Use it every day for about two weeks before building more, and write down what annoys.
- Then Habits, the next page. It is not designed yet.
- How it works: `docs/ARCHITECTURE.md`. How it looks and behaves: `DESIGN.md`. Tests: `docs/TESTING.md`.

## Keep an eye on
- **Check-in** is judged on made-up data so far. The marks (85% strong, 70% steady) and the limit are guesses; change them in `src/domain/check-in/check-in.ts` if a week feels wrong. Missed days exist only from 2026-12-23, so its first weeks look kinder than they were.
- **Phone:** turning days drops a few frames while the page draws. If sheets stutter, the blur behind them is the first thing to remove.
- Changes from another open device can take up to a minute. Left as it is (user's call, 2026-12-22).
- Checked by hand only: offline then reconnect, and two devices at once. Safari's frosted glass has not been tried.

## Built
- 2026-12-12: the planner, phone layout, sync, sign-in, export.
- 2026-12-22: motion and header polish (#2), reminders (#3), sheets and the time wheel (#4), safer repeats and spoken times (#5), sharing into Magpie (#6).
- 2026-12-23: missed repeats and hints (#8), the phone redesign and React Bits motion (#7), Check-in (#9).

## Decided while building
Judgement calls made without asking (2026-12-12). Change any of them by saying so.
- "Been away" means 4 or more days since the app was last opened (`AWAY_DAYS`).
- Repeats: past days show only stored rows; projections start today. A missed repeat is kept (and rolls over) only when today has no occurrence of its own, and only the latest one.
- A heading rolls over only if it still owns open tasks.
- A projected occurrence that gets touched is placed after the day's open tasks.
- An occurrence moved into Someday keeps its series link, so it is not regenerated on its old day; Someday shows no repeat for it.
- Shift+H/L puts the task at the end of the target day's open tasks.
- `settings` is one row per key (theme, pages off, …) instead of one JSON blob.
- Limits: task 500 chars, notes 20k, step 300, 50 steps, 20 links, list name 60, tab name 40.
- Next.js 16 renders the app in the browser only through `use(browser())` in the `(app)` layout.
- "Start fresh" after days away moves the old pile into a Someday list called "Later" (made in the first tab if missing).
- Offline: a hand-written `public/sw.js` (4 caching rules) instead of Serwist. Registered in production builds only.
- App icon: the magpie logo.
- Well-known sites have a bundled icon, others a coloured first letter. No requests go to the site or an icon service.
- Prettier formats the code (`pnpm format`), with the Tailwind class sorter.
- Sign-in is optional and lives in Settings → Account. The app works fully signed out; signing in uploads what is already on the device.
- The starting tab, Brain dump and Later have fixed ids, and a signed-in new device makes them only after its first pull, so two devices never make two of each.
- The server refusing a change (bad data) drops it from the outbox with a console warning, so one bad row cannot block the rest.
- Sign-out pushes first; if that fails it stays signed in and says why. Then it wipes the device copy.
- "Download everything" exports the device copy (works offline). `/api/export` exports the server copy.

## Reminders (built 2026-12-22)
- How it works: `docs/ARCHITECTURE.md`, "Reminders". Needs three values in Vercel (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `REMINDER_SECRET`) and two in Supabase Vault (`reminder_secret`, `reminder_url`). Without them everything else works and Settings says this browser can't show reminders.
- Tested with real Chrome and Google's push service against local Supabase.
- `web-push` was added with the user's OK (2026-12-22).

## Technical notes
- Name the date column `scheduled_on`. `current_date` is a PostgreSQL keyword meaning today.
- Store dates as plain `YYYY-MM-DD`, not timestamps.
- Use sortable position keys rather than 0, 1, 2, so moving a task changes one row and two devices clash less. TeuxDeux's order changed after a reload; ours must not.
- Create ids on the device, and mark deletions instead of removing rows, so offline changes can sync.
- Rollover must be safe to run twice and on two devices at once.
- A deleted or moved repeat must not come back when later ones are generated.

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
- Only `mocks/design-9.html` and `mocks/tasks-9.html` are still referred to. The other mocks can go once nobody needs them.
- Merged branches are still there, here and on GitHub.
- A throwaway TeuxDeux trial account still holds our test tasks. It can be left to expire.
- The folder is still called `teuxdeux-clone`.
