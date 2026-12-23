<div align="center">

<img src="public/icons/icon-192.png" width="96" alt="" />

# Magpie

**A calm daily planner. Type a task how you'd say it, and it lands on the right day.**

[See what it does](https://magpie.websujal.com/landing-page) · [Open the app](https://magpie.websujal.com) · [Releases](https://github.com/web-sujal/Magpie/releases)

<a href="https://magpie.websujal.com/landing-page"><img src="docs/images/landing.webp" alt="Magpie's landing page: “Call mum tomorrow at 5pm” being typed above four days of tasks" /></a>

</div>

It's free, works offline, and needs no account. Sign in only if you want your devices in step, or reminders.

## What it does

- **Understands you.** "Dentist next friday at 10am", "gym every mon, thu", "stretch in half an hour".
- **Brings unfinished tasks along.** At midnight they move to today. Nothing turns red.
- **Someday.** Lists for everything that has no date yet.
- **Check-in.** An honest, kind look at your week, and help when a day holds too much.
- **Gentle reminders,** even when the app is closed.
- **Every key does something.** `J` `K` to move, `X` to tick, `Shift` `L` for tomorrow, `Ctrl` `K` for anything, `?` for the rest.
- **At home on a phone.** Swipes, sheets, vibration, and sharing from other apps on Android.
- **Your data is yours.** Download everything, restore it, undo almost anything.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/landing/laptop-dark.webp" />
  <img src="public/landing/laptop.webp" alt="Magpie on a laptop: five days side by side, with the Someday lists below" />
</picture>

<p align="center">
  <img src="public/landing/phone-someday.webp" width="30%" alt="Someday on a phone" />
  <img src="public/landing/phone-days.webp" width="30%" alt="Today on a phone" />
  <img src="public/landing/phone-checkin.webp" width="30%" alt="Check-in on a phone after a strong week" />
</p>

## How it's built

Next.js, React, TypeScript, Tailwind, Dexie (IndexedDB) and Supabase.

1. **The device comes first.** Every change is saved in the browser at once, and the screen draws from there.
2. **Sync happens later,** through the app's own API. Changes merge field by field, so two devices can edit the same task.
3. **The server can be swapped.** Supabase sits behind a small set of interfaces.
4. **The rules are plain TypeScript.** Dates, repeats, ordering and merging have no React in them, and most of the tests.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). How it looks and behaves is in [DESIGN.md](DESIGN.md).

## Run it yourself

You need Node 24 and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/web-sujal/Magpie.git
cd Magpie
pnpm install
pnpm dev
```

Open http://localhost:3000. Everything on the device works without any setup.

<details>
<summary>Sign-in, sync and reminders</summary>

These need a Supabase project with the migrations in [`supabase/`](supabase/README.md), and these in `.env.local`:

| Variable | For |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sign-in and sync |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sign-in and sync |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Reminders |
| `VAPID_PRIVATE_KEY` | Reminders |
| `REMINDER_SECRET` | Reminders: lets only the database's timer send them |

</details>

## Tests

| Command | What it checks |
|---|---|
| `pnpm test` | The rules, the device store and components |
| `pnpm test:e2e` | The real app in a browser, on desktop and phone |
| `pnpm test:db` | The database's merging and access rules (needs Docker and `pnpm db:start`) |
| `pnpm test:contract` | The server against a local Supabase (same) |

`pnpm lint`, `pnpm typecheck` and `pnpm format:check` cover the rest. See [docs/TESTING.md](docs/TESTING.md).

## Contributing

Ideas, bug reports and pull requests are welcome. For anything bigger than a fix, [open an issue](https://github.com/web-sujal/Magpie/issues) first, so we can agree on it before you spend your time. Then:

- Read [DESIGN.md](DESIGN.md). It decides how Magpie looks, behaves and speaks.
- Keep commits small, in the style `feat(scope): what changed`.
- Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` before opening the pull request.

## Thanks

- [TeuxDeux](https://teuxdeux.com), for the idea of days side by side with a Someday below. Magpie is not connected to it.
- [React Bits](https://reactbits.dev), for the tick, chips, swipes, counter and time wheel.

## Licence

[MIT](LICENSE), except the React Bits components in `src/components/react-bits/` and `src/components/vendor/`. Those are MIT with the Commons Clause: fine inside an app, but not to be sold or shared on their own. See [their licence](src/components/react-bits/LICENSE.md).
