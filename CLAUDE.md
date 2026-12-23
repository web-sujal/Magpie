# Magpie

Personal daily planner inspired by TeuxDeux, restyled in Material 3 Expressive. One user, laptop + Android, everything free. Design is locked (2026-12-10); architecture agreed (2026-12-11); app built and live at https://magpie.websujal.com (2026-12-12); reminders, the phone redesign and Check-in since (2026-12-23).

Read in this order:
1. `TODO.md`: where we are, what is next, open questions.
2. `DESIGN.md`: how Magpie looks and behaves. **Wins over every other file.**
3. `docs/ARCHITECTURE.md` and `docs/TESTING.md`: how it is built and tested (`docs/architecture.html` is the visual version).
4. `mocks/design-9.html`: the planner's mock, and `mocks/tasks-9.html` for Check-in. The app has moved on from both. Visual reference only; do not build on its code.
5. `SPEC.md`: how the original TeuxDeux behaves. Reference for details, not requirements.

Commands (pnpm only, never npm): `pnpm dev`, `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`. Database: `pnpm db:start` (Docker), `pnpm test:db`, `pnpm test:contract` (server adapter vs local Supabase). Browser: `pnpm test:e2e`. Remote: `pnpm exec supabase db push --remote`, before merging code that needs the new columns; pushing `master` deploys.
Commits: small and modular, conventional style (`feat(scope): …`). `mocks/` stays out of git.

View the mock: `python3 -m http.server 4173 --bind 127.0.0.1 --directory mocks`, then open http://127.0.0.1:4173/design-9.html

Keep replies short. The user wants low effort on their side: recommend, don't survey.
