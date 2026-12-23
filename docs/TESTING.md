# Magpie testing

Read with `docs/ARCHITECTURE.md`. Adapted from the user's sh0p testing playbooks.

## Only meaningful tests
A test exists to fail when someone breaks something the user would notice: order, lost tasks, wrong dates, sync losing a change. If a failure would not make you change code, do not write it.

| Do | Don't |
|---|---|
| Rules: ordering, rollover, repeats, merge, parsing | Snapshots, class names, layout |
| Commands: the write and its undo | "Renders without crashing" |
| The control that matters (tick, Escape cancels) | The same fact at three layers |
| `it.todo` for agreed but unbuilt behaviour | Tests for coverage numbers |

## Stack
| Tool | Use |
|---|---|
| Vitest | runner |
| fake-indexeddb | real Dexie code in tests, no browser |
| Testing Library + `userEvent`, jsdom | hooks and controls |
| Playwright | a few end-to-end flows, desktop and phone sizes |
| Supabase CLI (local, Docker) | optional: store adapter and row-level security tests |

Commands:
```bash
pnpm test           # all unit tests, once
pnpm test:watch
pnpm test:e2e       # Playwright against a production build
pnpm test:db        # merge and row-level security, in SQL; needs `pnpm db:start`
pnpm test:contract  # the server adapters against local Supabase; needs `pnpm db:start`
pnpm typecheck && pnpm lint
```
`pnpm test` never needs the network or a database.

## Where tests go, by value
| Layer | Value | How |
|---|---|---|
| `domain/` | **Highest** | Pure input/output. Fixed "today" passed in, never `new Date()` inside rules |
| `data/commands`, `undo` | High | fake-indexeddb; assert rows after the command and after undo |
| `sync/engine` | High | against an in-memory fake `/api` |
| `server/` adapters | High, run on demand | the shared `StorePort` contract suite |
| `features/*/hooks` | Medium | `renderHook` over a seeded fake DB |
| `features/*/components` | Low | only the control that matters |
| `e2e/` | A few | flows that cross screens or need a real browser |

Tests sit next to their file: `rollover.ts` → `rollover.test.ts`. The seeded device store lives in `src/test/`, the fake server in `src/sync/fake-server.ts`. A fixture used by one file stays in that file.

## Must-have cases

**Order**
- Order is the same after reload (TeuxDeux failed this).
- New task goes above done ones; completing goes to the top of done; reopening goes to the bottom of open.
- Moving one task changes one row.
- Heading fold: a heading owns tasks up to the next heading; deleting a heading keeps its tasks; folding does not change the day's count.

**Rollover**
- Unfinished past tasks land on today above today's tasks, in their old order, marked with the first missed day.
- Running it twice changes nothing the second time.
- Two devices running it give the same rows after merge.
- After a long gap it asks instead of moving; "move to Someday" puts them in a list.

**Repeats**
- Parser: `every day`, `every weekday`, `every weekend`, `every 2 weeks`, `every mon, thu`, `every month`, and the "understood as" hint.
- Next three dates, including month ends (31st) and leap years.
- A deleted or moved occurrence never comes back.
- Missed ones do not pile up: only the latest due one exists.
- Two devices creating the same occurrence make one row (same id).
- Moving one keeps it in the series; "this and later" splits it.

**Sync**
- Per-field merge: offline text edit on one device + tick on the other keeps both.
- Newest clock wins per field; a device clock hours ahead does not win forever.
- Deletes sync and are not undone by an older edit.
- Push is safe to repeat (same change twice = one result).
- Pull pages with `more` until done; cursor only moves after rows are saved.
- Outbox entries leave only when the server confirms them.
- A task added to a list deleted on another device lands in "Found after sync".

**Check-in**
- Moving a task off a day that has started counts as missed; before that, or on the day it was added, it does not.
- Today is never judged; on Monday it is last week that is.
- Undo takes the missed day back.

**Reminders**
- Two runs at once never both send. A failed send is tried again.
- A task done, moved or deleted stays quiet.

**Undo**: each command's undo restores the exact rows, and the undo itself syncs.

**Safety**
- Links: only http/https become links or resources; `javascript:` is refused.
- Notes Markdown shows no raw HTML.
- Row-level security: user B cannot read or write user A's rows (`pnpm test:db`).

**Controls (component tests)**
- Escape cancels an edit, Enter saves.
- Single-key shortcuts do nothing while typing.
- `G` then `S` goes to Someday.

## The server contract suite
One test file, `server/store.contract.ts`, exports the cases above that touch the server (push, pull, merge, delete, cursor, isolation between users). Each adapter runs it:
- `server/supabase/store.test.ts` → local Supabase.
- later `server/postgres/store.test.ts` → a throwaway Postgres.

A new adapter is ready when this suite passes. This is what makes swapping the server safe.

## End-to-end (Playwright), keep it short
29 tests in `e2e/`, on a production build:
- `planner.spec.ts`: order after reload, keyboard only, drag, typed dates and times, search, backup and restore, repeats, offline, a push notification.
- `phone.spec.ts`: dock, composer, sheets, swipes, hold to drag, back button, search, sharing from another app.
- `check-in.spec.ts`, `check-in.phone.spec.ts`: a heavy week put right and undone, a strong one, the first days.

Not covered here, only checked by hand: offline then reconnect to the real server, and two devices as one user. `sync/engine` tests cover the rules behind both.

If the offline, push and sharing tests time out, a dev server is answering on the test port: the service worker is only in production builds.

## Manual checks (jsdom cannot)
Real Android phone: install, swipe, long-press drag, back button, keyboard over the composer. Safari: frosted glass fallback. Dock labels never cut off. Reduced motion and reduced transparency. Write down what was checked and what was not.

## Writing a test
1. Would a failure mean a real bug? If not, stop.
2. Agreed but not built yet → `it.todo("…")` with the `DESIGN.md` line in the name.
3. Pick one layer, lowest first: `domain`, then `data`, then hook, then component.
4. Pass "today" and clocks in; never depend on the real date or time.
5. Name the outcome in plain English: `it("keeps both a text edit and a tick made offline on two devices")`.
6. Do not change product code just to make a test pass unless the test found a real bug.
