# Magpie architecture

Status: agreed 2026-12-11, built, live. Describes the app as it is on 2026-12-23. Visual version: `docs/architecture.html`. Tests: `docs/TESTING.md`. Look and behaviour: `DESIGN.md` (wins on behaviour).

Adapted from two of the user's work docs (sh0p admin and storefront `nextjs-arch.md`). Kept: "UI is disposable, logic is permanent", feature folders, thin routes, grouped hook returns, one default export per component, colocated tests. Changed: no axios or TanStack Query, because the screen reads from a database on the device, not from the network.

## The idea in four lines
1. **The device is the first copy.** Every change is written to IndexedDB at once and the screen redraws from it. No spinners while typing, works offline.
2. **Sync happens later, in the background**, through *our own* API (`/api/sync/*`), never by the browser talking to Supabase tables directly.
3. **The server is behind ports**, mainly `AuthPort` and `StorePort`. Today they are Supabase. Later: our own Postgres and server, by writing one new adapter. The client does not change.
4. **The rules live in plain TypeScript** (`domain/`): ordering, rollover, repeats, merging. No React, no IO. That is where most tests go.

## Stack
| Part | Choice | Why |
|---|---|---|
| App | Next.js (App Router) + TypeScript, React | Client-rendered only (no SSR); route handlers give us our own API |
| Device store | IndexedDB via Dexie, `useLiveQuery` | Instant, offline, reactive |
| UI state | Zustand (selection, open panels, Someday size) | Small, no providers |
| Styling | Tailwind v4 with the `DESIGN.md` colours as CSS variables; plain CSS for glass | Same as the user's other projects |
| Motion | `motion`, and `src/lib/motion.ts` on top of it | One spring for everything that moves |
| Smooth scroll | `lenis`, on the landing page only | The wheel glides, so scroll-driven scenes do too |
| Drag | dnd-kit | Mouse, touch long-press and keyboard |
| Ordering | `fractional-indexing` | Moving a task changes one row |
| Markdown | `react-markdown` (raw HTML off) | Safe notes |
| Reminders | Web push (`web-push`), a timer in Postgres | Free, and works with the app closed |
| Offline | Hand-written service worker (`public/sw.js`), web manifest | Installable PWA |
| Server data | Supabase Postgres + Auth (emailed code) | Free tier |
| Hosting | Vercel Hobby | Free for personal use, made for Next.js |

Free-tier notes: a Supabase project pauses after about a week without use; daily use keeps it awake. Sign-ups stay on (user's call, 2026-12-12); each account only sees its own rows.

**No SSR (decided 2026-12-11).** Every page is client-rendered: a static shell that reads the device copy, so there are no hydration mismatches. The Next.js server only runs `/api/*` and the sign-in actions. Signing in is optional (Settings → Account); signed out, the app works on the device alone. Offline, the service worker serves the cached shell.

## Layers

```
 app/            routes only: thin pages, layouts, /api route handlers
   │
 features/*/     components (disposable)  ──uses──▶  hooks (permanent)
   │                                                   │
   │                                     data/ (device DB, commands, undo, outbox)
   │                                                   │
   │                                     sync/ (client engine, talks to /api only)
   ▼                                                   ▼
 domain/  pure rules, imported by everyone above, imports nothing
 server/  ports + adapters, imported only by app/api and server components
```

Import rules (enforced with ESLint `no-restricted-imports`):
- `domain/` imports nothing from the app, React or the browser.
- `data/` and `sync/` never import React components or `server/`.
- `features/*/components` never touch Dexie, `fetch` or `server/` directly; they go through hooks.
- `server/` is server-only (`import 'server-only'`). Nothing in `features/` or `data/` may import it.
- Only `server/index.ts` knows which adapter is in use.

**The test:** delete every `features/*/components/` folder; `domain/`, `data/`, `sync/` and `server/` still compile and their tests still pass.

## Folders

```
src/
├── app/
│   ├── (app)/layout.tsx          # browser-only gate (no SSR), shell (AppFrame)
│   ├── (app)/page.tsx            # Days
│   ├── (app)/someday/page.tsx    # phone index + full-size Someday
│   ├── (app)/check-in/page.tsx
│   ├── (app)/settings/page.tsx  # sign-in lives here too
│   ├── landing-page/page.tsx     # public page about the app, outside the shell; no device data
│   ├── actions/account.ts        # sign-in server actions
│   ├── api/sync/pull/route.ts
│   ├── api/sync/push/route.ts
│   ├── api/export/route.ts
│   ├── api/reminders/            # device, act, run
│   └── manifest.ts
├── domain/                       # PERMANENT, pure
│   ├── dates/       # 'YYYY-MM-DD' helpers, typed dates and times
│   ├── order/       # fractional keys, open/done grouping, heading folds
│   ├── tasks/       # types, limits, quick-add parsing, search, what other apps share
│   ├── repeat/      # rule type, parser, next dates, which occurrences exist
│   ├── reminders/   # what is due, and the words
│   ├── rollover/    # what moves to today; "been away" check
│   ├── check-in/    # missed days, day totals, the limit, the week's verdict, quotes
│   └── sync/        # hybrid clock, per-field merge, change type
├── data/                         # device store
│   ├── db.ts        # Dexie schema, versioned
│   ├── commands/    # every write: addTask, moveTask, complete… (returns its inverse)
│   ├── write.ts     # the one way to save: row + outbox in one transaction, missed days
│   ├── undo.ts      # undo stack of inverses
│   └── export.ts  backup.ts  # "Download everything", and reading it back
├── sync/
│   ├── engine.ts    # push outbox, pull since cursor, retry with backoff
│   └── transport.ts # fetch to /api/sync/*
├── server/
│   ├── ports.ts     # AuthPort, StorePort, DevicePort, ReminderPort, PushPort (interfaces only)
│   ├── push.ts  reminders.ts  # sending a notification; one run of the timer
│   ├── supabase/    # adapters used now
│   └── index.ts     # picks the adapter from env
├── features/
│   ├── days/  someday/  check-in/  details/  tasks/  command-menu/  keyboard/
│   ├── shell/       # frame, rail, header, menu items, UI state
│   ├── phone/       # dock, composer, sheets, week strip, back button
│   ├── account/  settings/  reminders/  rollover/
│   ├── landing/     # the landing page; its demos use the real parser and controls, and save nothing
│   └── <feature>/components/  <feature>/hooks/
├── components/shared/   # Glass, ButtonGroup, Checkbox, Dialog: used by 2+ features
├── components/react-bits/ # copied and adapted: SpringCheck, JellyRadio, SwipeRow, CountUp (licence inside)
├── components/icons/  vendor/  # generated by scripts/gen-icons.mjs; the time wheel
├── lib/                 # cn(), motion, sound and vibration, push, theme
├── styles/tokens.css
└── test/                # setup, a seeded device store
supabase/migrations/*.sql  # plain Postgres, portable (Supabase-only bits in one file)
e2e/                     # Playwright flows
```

Do not create a folder before it has a file.

## Data model

Dates are `YYYY-MM-DD` text-like `date` columns. Ids are UUIDs made on the device. Nothing is hard-deleted by the app: `deleted_at` marks it.

Every synced table also has the **sync columns**: `user_id`, `created_at`, `updated_at`, `deleted_at`, `clocks jsonb` (per field: the clock of its last change), `rev bigint` (a per-user counter the server bumps on every row write; used as the pull cursor).

### `tasks`: tasks and headings, on a day or in a list
| Column | Type | Notes |
|---|---|---|
| `id` | uuid | |
| `kind` | `'task' \| 'heading'` | headings cannot be completed |
| `text` | text | links stay in the text |
| `scheduled_on` | date, null | a day… |
| `list_id` | uuid, null | …or a Someday list. Exactly one of the two is set |
| `position` | text | fractional key within its day or list |
| `done_at` | timestamptz, null | done tasks sort by this, newest first |
| `highlight` | `red \| amber \| blue \| teal`, null | |
| `notes` | text | Markdown |
| `folded` | bool | headings only |
| `series_id` | uuid, null | set when it is one occurrence of a repeat |
| `occurrence_on` | date, null | the date the series gave it; stays when moved |
| `rolled_from` | date, null | first day it was missed, shows "from Tue" |
| `at_time` | `HH:MM`, null | when to be reminded, on its day; also on `series` |
| `missed_on` | jsonb, null | the days it was on and did not get done, oldest first; what Check-in counts |
| `settled_at_miss` | integer, null | how many missed days it had when last decided on in Check-in |

### `steps`
`id`, `task_id`, `text`, `done`, `position` + sync columns.

### `links` (Resources)
`id`, `task_id`, `url` (http/https only, checked in `domain` and by a database check), `label`, `position` + sync columns. Links typed in the task text are read from the text, not stored twice.

### `series`: repeat rules
| Column | Notes |
|---|---|
| `id` | |
| `rule` | jsonb: `{ freq: day\|week\|month\|year, interval, weekdays?, times? }`, samples below |
| `starts_on`, `ends_on` | `ends_on` is set when "this and later" splits a series |
| `text`, `highlight`, `notes` | three fields: the template copied into each new occurrence |
| `steps`, `links` | jsonb, null: `[{ id, text }]` and `[{ id, url, label }]`, also part of the template. A day's copy gets the id UUID v5 of `task + template id`, so two devices make the same rows (`domain/repeat/template.ts`) |

Rule samples. Missing parts come from `starts_on`; the 31st becomes the last day of shorter months.
```js
every day        { freq: "day",   interval: 1 }
every weekday    { freq: "week",  interval: 1, weekdays: ["mon","tue","wed","thu","fri"] }
every weekend    { freq: "week",  interval: 1, weekdays: ["sat","sun"] }
twice a week     { freq: "week",  interval: 1, times: 2 }
every 2 weeks    { freq: "week",  interval: 2 }
every month      { freq: "month", interval: 1 }
```

### `tabs` and `lists`
`tabs`: `id`, `name`, `position`. `lists`: `id`, `tab_id`, `name`, `position`. Both + sync columns.

### `settings`: one row per setting key
`id`, `key` (theme, pages switched off, details position, Someday size, days shown, last tab, name, picture, reminders), `value jsonb` + sync columns. One row per key, so two devices changing different settings never clash. Things that belong to one device (last opened date, device id) stay only in IndexedDB.

## How the tricky parts work

**Order.** On a day, open tasks sort by `position`; done tasks sort by `done_at`, newest first, under them. In a Someday list everything sorts by `position`, done or not (`keepsPlace`). Completing and reopening only change `done_at`, so a reopened task is back where it was; new tasks go after every row, done ones too. Headings own the tasks below them up to the next heading (computed, not stored). Ties in position break by `id`, so the order never changes on reload.

`position` is text, sorted as text: the midpoint key between the two neighbours from `fractional-indexing` (`a0`, `a1` → `a0V`), so a move changes one row. Same neighbours give the same key; the `id` tie-break keeps order identical on every device. Keys only grow when tasks keep landing in the same gap; past 50 characters, re-key that one day or list.

**Repeats.** Only real occurrences are stored. Future ones are *projected*: computed from `series` for display, and saved as a row the moment you touch one (edit, complete, move, delete). An occurrence's id is derived from `series_id + occurrence_on` (UUID v5), so two devices creating it make the same row. The generator skips any date that already has a row, including deleted or moved ones, so they never come back. Missed occurrences do not pile up: only the latest due one is created. Moving one changes `scheduled_on` and keeps `occurrence_on` and `series_id`. Changing "this and later" ends the series the day before and starts a new one; later occurrences already stored move to the new series with it, so none is made twice. Storing an occurrence is not itself undone (`storing` on an `Edit`): undo puts its values back and leaves the row.

**Weekly goals** (`times`). `occurrence_on` numbers the turn instead of naming the day: Monday is the first turn of that week, Tuesday the second. `scheduled_on` is the day it was shown or done on. One turn is projected at a time, on today. So ids, sync and "this and later" work as for any repeat.

**Rollover.** On open and at midnight, after a pull so it decides on fresh data (right away if offline): open tasks with `scheduled_on` before today move to today, above today's tasks, keeping their order, with `rolled_from` set the first time. Running it twice or on two devices gives the same result. If the last open was several days ago (4 or more, `AWAY_DAYS`), ask first: keep on today, or move to Someday.

**Missed days.** A move overwrites `scheduled_on`, so the day left behind is kept in `missed_on`. `data/write.ts` adds it to every user edit that takes an open task off a day that has started (`domain/check-in`: `missedAfter`), so no command can forget to. It is part of the same change, so undo and sync carry it. Every total in Check-in is computed on the device from the rows; none is stored, so a rule can change later and the past still counts right. Days before 2026-12-23 have no missed days.

**Undo.** Every command in `data/commands` returns its inverse. `Ctrl+Z` applies the inverse as a new change, so undo also syncs. The stack lives in memory for the session.

**Sync.** Each device keeps its full copy, an outbox of unsent changes, and a cursor (last `rev` pulled).
- Saving a row and adding its change to the outbox happen in one IndexedDB transaction (transactional outbox).
- A change is `{table, id, fields, clocks}` (one clock per field). Clocks are hybrid logical clocks, one sortable string `2026-12-11T11:12:00.000Z_0000_d7f3a9` (time, counter, random device id): never backwards, never tied, compared with `>`. `clocks` keeps only the latest one per field, not history.
- The server keeps the newest clock per field, so the latest *made* edit wins, not the latest synced. Clocks more than a few minutes in the future are replaced by server time.
- A delete beats edits from other devices; only undo brings it back. A task added offline to a list deleted elsewhere goes to a "Found after sync" list.
- Push: an outbox entry is removed only when the server confirms it. Resending is harmless. Waiting edits to the same row merge into one entry (each field keeps its own clock).
- Pull: `rev > cursor order by rev`, in pages (index on `(user_id, rev)`); the cursor moves only after a page is saved, so a dropped sync resumes. `rev` is overwritten on each write, so it says when a row last changed, not how many rows exist.
- Runs after changes (debounced), on focus, on reconnect, on a timer; failures back off up to about a minute.
- Ask for persistent storage; if the browser wipes it anyway, pull again. Sign-out pushes first, then wipes the device copy.
- Known limit: the same field edited on two offline devices loses the older edit.
- New modules (habits, people, movies): a new table gets the sync columns, a Dexie store and one line in the synced-tables list. Same `rev` counter, same outbox, same push and pull; the engine and `magpie_apply` stay unchanged.

**Reminders.** The server decides when, the browser's push service (Google's FCM for Chrome) carries it, and the service worker shows it, so the app can be closed.
```
 every minute           something may be due         encrypted                  wakes
 pg_cron in Postgres ─▶ POST /api/reminders/run ─▶ push service (Google) ─▶ public/sw.js ─▶ notification
 (usually stops here)   decides, claims, sends      holds it up to 2 hours       Done / In an hour ─▶ /api/reminders/act
```
- *Address.* `src/lib/push.ts` asks the browser for a private web address and two keys (`push_devices`, one row per browser, with its time zone). It is checked again on every open. Our server only ever calls addresses of known push services.
- *Deciding.* `magpie_device_may_have_due` (SQL) is a cheap "maybe". `domain/reminders/due.ts` makes the real decision, with the same repeat rules as the app, on the device's own clock.
- *Queue.* There is none to run: the tasks are the queue, and `reminders_sent` remembers `(device, key)`. A run claims keys first, so two runs never both send. A failed send drops its claim and the next minute tries again; a crashed claim is free after two minutes. The window is two hours.
- *Buttons* become ordinary changes with a clock, through the same `push` as sync.
- *Secrets.* A VAPID key pair signs our messages. `reminder_secret` is shared by the timer and the app; the database checks it too, so the app needs no all-powerful database key.
- Plain Postgres is in `20261222000001_reminders.sql`; the timer, Vault and access rules are Supabase-only, in the next file.
- Known limit: a reminder made offline is unknown to the server until that device is online again.

**Back button (phone).** Each open layer (sheet, selection, open list, search) adds a history entry through `useBackLayer`; back pops the newest. Layers closed another way drop their entries in one step. Opening a page right after closing a layer goes through `afterLayers`, so the two do not race. `AppFrame` lives in `(app)/layout.tsx` and stays while pages change; Next keeps earlier pages hidden, so nothing in a page may assume it is the only one.

**Motion.** What changes place goes through `glide` in `src/lib/motion.ts`: the way home is worked out once from motion's spring and handed to the browser as one animation of `translate`, so it stays smooth while React is busy, and a new glide starts from where the last one is, with its speed. Never measure an element's place while it moves without taking `offsetOf` off. Fingers use `hold` and `place` on the same value. `transform` belongs to dnd-kit. A CSS entrance animation must lose its class once played, or it plays again when React moves the row.

**Whose swipe is it (phone).** A sideways swipe on a task is the row's (`react-bits/swipe-row`, marked `data-swipe-row`); anywhere else it is the pager's. Holding still for 280ms hands the finger to dnd-kit, and the row lets go. Up and down is always the browser's.

**Export.** `/api/export` and a device-side export both write one JSON file of every table. The data is never stuck.

## API and swapping the server

The client knows only these endpoints:

| Endpoint | Body | Returns |
|---|---|---|
| `POST /api/sync/push` | `{ changes: Change[] }` | `{ accepted: id[], rejected, rev }` |
| `GET /api/sync/pull?since=<rev>` | | `{ rows: Row[], rev, more }` |
| `GET /api/export` | | JSON file |
| `POST /api/reminders/device`, `DELETE` | a browser's push address | `{ ok }` |
| `POST /api/reminders/act` | `{ task, action: done\|later, timezone }` | `{ ok }` |
| `POST /api/reminders/run` | none; for the timer, with the secret | `{ sent, failed }` |
| sign-in | server actions: `sendCode(email)`, `verifyCode(email, code)`, `signOut()` | |

Route handlers check input with Zod, get the user from `AuthPort`, and call `StorePort`:

```ts
// server/ports.ts
export interface AuthPort {
  currentUser(): Promise<Account | null> // { id, email }
  sendCode(email: string): Promise<void>
  verifyCode(email: string, code: string): Promise<Account>
  signOut(): Promise<void>
}

export interface StorePort {
  push(userId: string, changes: Change[]): Promise<{ accepted: string[]; rejected: Rejected[]; rev: number }>
  pull(userId: string, since: number, limit: number): Promise<{ rows: Row[]; rev: number; more: boolean }>
  exportAll(userId: string): Promise<ExportFile>
}
// Reminders add DevicePort, ReminderPort and PushPort: see the file.
```

**Now:** `server/supabase/` implements both with `@supabase/ssr`, using the signed-in user's session so row-level security also applies. The per-field merge is one plain Postgres function, `magpie_apply(changes jsonb)`, in `supabase/migrations`.

**Later (own server or plain Postgres):**
- Postgres only: write `server/postgres/store.ts` (for example with `postgres` or Drizzle) against the same migrations. Keep Supabase Auth or switch auth too.
- Own server: point `transport.ts` at it and serve the same endpoints.
- Either way: run the `StorePort` contract tests against the new adapter, export from the old one, import into the new one.

To keep that cheap, the migrations use plain Postgres only. Supabase-only parts (`auth.uid()` in policies, `auth.users`) stay in one migration file of their own.

## Code conventions (from the user's work docs)
- Arrow functions everywhere unless the framework needs otherwise.
- Component files: one `export default`; private helper components may stay in the file unexported. `app/` may add Next's named exports (`metadata`, …).
- Screen hooks return grouped slices (`{ day, list, selection, actions }`) and the UI uses `slice.field`. Split a big hook into focused hooks behind the same shape.
- One definition of every limit (text length, number of steps), shared by validation and input hints.
- A component lives in its feature until a second feature needs it; then it moves to `components/shared/`.
- Tests sit next to the file they test. See `docs/TESTING.md`.
