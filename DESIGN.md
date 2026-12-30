# Magpie design

Current mock: `mocks/design-9.html` (2026-12-10): design 8 plus navigation, the new phone layout, glass, resources and Settings. **Locked by the user on 2026-12-10.** Items marked **[change]** differ from that mock. All of it is built except Habits, People and Movies; Check-in came later, from `mocks/tasks-9.html`.

## Principles
- Open it, add or tick something, leave. Tasks are the main thing on screen; controls stay quiet.
- Keyboard-first on desktop, thumb-first on the phone.
- Expressive comes from shape, motion and big date numbers, not from more colour or more boxes.
- Calm is not bland. Cut repeated icons and boxes, but keep the colour, tonal shapes and button groups. The user rejected a version with neutral controls as "killing the expressive".
- Reduce noise. When unsure, remove it or show it only on hover, selection or in details.
- No scores, streaks or guilt on the planner. Honest numbers live on one page you choose to open, Check-in. Short, plain copy.

## Voice
The app should feel warm and personal, so you want to come back. The user's reference is the copy on sh0p.in/join-beta: a friend who gets it, a little playful.
- "Someday" stays: the user finds it kind and personal.
- Warmth goes in the quiet moments: empty days, everything done, coming back after a gap, sign-in, errors. Buttons, menus and settings stay plain.
- Never guilt, never nag, never cheer every tick. One short line, then out of the way.
- **[change]** Only "A quiet day" is in the mock. Examples, not final copy: empty day "A quiet day"; all done "That's everything. Go enjoy your evening."; after a gap "Good to see you. Want to start fresh?"; offline "No internet, no problem. It's saved here."

## Colour

| Role | Light | Dark |
|---|---|---|
| Background | `#FBF8F3` | `#141311` |
| Surface low / base | `#F5F1EA` / `#EFEAE1` | `#1B1A17` / `#22201D` |
| Surface high / highest | `#E8E2D8` / `#DFD8CB` | `#2C2A26` / `#383530` |
| Text / muted text | `#1C1B18` / `#5A5649` | `#EBE5DA` / `#C9C2B2` |
| Outline / faint outline | `#8C8677` / `#D6CFC0` | `#948E7F` / `#4A4639` |
| Primary / on it | `#C4281C` / `#FFFFFF` | `#FFB4A8` / `#5C0A04` |
| Primary container / on it | `#FFDAD3` / `#4A0A04` | `#8A1C12` / `#FFDAD3` |
| Secondary / on it | `#3B4A5C` / `#FFFFFF` | `#BCC7DB` / `#26323F` |
| Secondary container / on it | `#D9E3F2` / `#0F1D2E` | `#3B4A5C` / `#D9E3F2` |
| Tertiary container / on it | `#A8F0EE` / `#002020` | `#004F51` / `#A8F0EE` |
| Amber container / on it | `#FFE08A` / `#3A2A00` | `#5E4600` / `#FFE08A` |
| Today column | `#FBE3DC` | `#33201C` |
| Good (Check-in's panel) / on it | `#1F6B45` / `#FFFFFF` | `#004F51` / `#A8F0EE` |
| Good container / on it | `#CDE9D2` / `#0D2F1C` | `#004F51` / `#A8F0EE` |
| Done / to do in charts | `#2F8553` / `#C3BBAB` | `#8CD6A6` / `#5F5A50` |

- Task highlights: red, amber, blue, teal, using the primary, amber, secondary and tertiary containers.
- Primary: the year, today, New task, active tab, selected chips, selection and ticks. Active view and theme use the primary container, so New task is the only solid red in the toolbar; Someday size and weekdays use secondary.
- On today's column, muted text, outlines and quiet fills are mixed with primary (`.on-today`), because the paper greys look muddy on pink.
- **One day at a time, light theme:** everything around the day's card is dimmed to a dusty rose, today's pink turned down (`.dimmed` in tokens.css), the installed app's title bar too, and the rail, header and Someday are blurred, so only the day is bright and sharp. Each of them sharpens while it is pointed at, used by keyboard, or a task is dragged. No blur on touch screens. Not on the phone, and not in the dark theme.
- Follow the system theme at first, then remember the user's choice.

## Type
- Display: Bricolage Grotesque (month, date numbers, list names, dialog titles). Body: Hanken Grotesk.
- Month 34px/800, date numbers 40px/800, task text 15px/500 (16px on the phone), labels 11.5 to 13px/600 or 700.
- Host the fonts with the app so it works offline.

## Shape and motion
- Columns 28px, Someday 32px, its lists 22px, dialogs 36px, rows 14px, controls 44px-tall pills.
- Button groups: outer ends round, inner corners 6px. Pressing or selecting changes the shape.
- Today's date badge is a squircle with one tight corner: `20px 20px 20px 6px`.
- Checkbox: rounded square when open, circle when done.
- Fast and purposeful: what appears or changes shape in place settles within 180ms, with a strong ease-out. What changes place moves on one spring that looks done after about 240ms (2026-12-23): it starts gently instead of leaping, keeps the finger's speed, and can be caught or sent elsewhere on the way without a jump. Typing and moving the selection are instant. The command menu opens with the same short fade and pop as every other dialog. Respect reduced motion.
- Ticking is one spring (React Bits SpringCheck): the box turns round, fills with a small bounce, the tick is drawn, the words go quiet and the line runs through every line of the text. The row glides to the done group on the same clock while the others close the gap. Steps tick the same way.
- Choice chips (React Bits JellyRadio): the picked one swells and nudges the others aside.
- Ticks, chips and row swipes are taken from React Bits (`src/components/react-bits/`) with their physics kept. Do not replace them with our own curves.
- Rows, the day board and Someday glide from where they were (`src/lib/motion.ts`); nothing teleports.
- Dragging lifts the row itself. The target column gets an outline and opens a gap where the task will land.

## Glass
- Only for things floating over content: phone dock, phone task toolbar, small menus. Never for columns, cards or sheets.
- Liquid glass (the rim bends what is behind it) in Chromium; frosted glass elsewhere, such as Safari and Firefox. Solid when the system asks for less transparency.
- Method from `/home/sujal/projects/work-nakul/sh0p-ops`, `components/ui/LiquidGlass.tsx` (dock styles: `.bnav` in `app/hq.css`): an SVG displacement map used through `backdrop-filter`. Redraw the map once the size settles, not on every frame.
- Tint about 60% so icons stay readable over busy text.

## Navigation
- **Items:** Days, Someday, Check-in; later Habits, People, Movies. Each can be switched off in Settings, except Days. Switching off hides, never deletes.
- **Phone:** floating dock, with a separate `+` beside it. The active item widens to show its name and its icon swings (from `sh0p-ops`: emphasized easing, label animated to its measured width, no overshoot sideways).
- **One hand:** swipe anywhere along the dock, `+` included, to change page (user, 2026-12-24: the far item is out of reach on a big phone). How far the thumb moves is what counts, not where it is. The highlight follows, each item is felt, letting go opens it. It travels like rubber (React Bits' RubberSegment): it stretches over both items, then its back edge catches up.
- **Desktop:** slim left rail with the magpie logo on top, icon and small label, avatar at the bottom for Settings. Days shows the planner; Someday makes Someday full size. `G` then `D`, `S`, `I` (Check-in), or `,` for Settings.
- **Modules feed today:** Habits and People add one row of small chips at the top of today. Movies never does. No streaks, no badges on the dock.
- Dock and rail labels must never be cut off, including "Someday" with all five items on. The user saw clipped labels in the mock. Measure after the fonts load, and again when they change.
- The Habits, People and Movies pages are not designed yet.

## Desktop layout
- **Header:** left, "December **2026**" with the range below ("10 Dec – 14 Dec"). Right: Today (only when away), date arrows, 1/3/5 view, New task split button, Ctrl K, light/dark switch, help. Up to 1320px wide they tighten to stay on one row: no Ctrl K hint, and one button that switches the theme.
- **Day header:** date, weekday, and how far off it is (Today, Tomorrow, In 3 days; the month past two weeks).
- **Days:** 1, 3 or 5 columns. Seven is left out because the columns get too thin.
- Today's column is 1.35 times as wide as the others.
- **Empty day:** full-size star blob in neutral colours, only "A quiet day" below. It takes colour only while a task is dragged over it; the whole column accepts the drop and gets an outline. Until the first task is ever written, today also says how to write one: "Type it how you'd say it, like “Call mum tomorrow at 6pm”."
- **Add a task** is plain text until hover or focus.
- **Someday:** tabs, each holding lists. Half, full or hidden, by button, `S`, or dragging the top edge. At full size the days become a strip of drop targets. Lists scroll sideways, and end with a "New list" card. On the phone "New list" is also at the top, and asks which tab when there are several. **Drag a list by its name** to put it elsewhere in the row, or drop it on a tab to move it there: it shrinks towards the pointer and the tab lights up. **Drag a tab** to reorder tabs. A list's menu has Move to: the tabs open beside it, on the side with room, with a box to find one from 8 tabs. With one other tab the menu names it right away. A list that changes tab goes to the end of it and offers Undo.
- **Shared from other apps:** on Android, Magpie is in the Share menu once installed. What is shared becomes a task in a Someday list of its own, "Shared from other apps", made the first time. The title is the name, the link goes to resources and the rest to notes. Nothing in it is read as a date. The list can be renamed or moved and still gets them.
- **[change]** Someday remembers its size, as do the view and the last tab.
- Tabs and lists: `+` to add. No menu icons at rest. List: `⋮` replaces the count on hover or keyboard focus, or right-click; on touch, tap the name. Tab: click the active one again, or right-click any. Counts are plain text. Rename in place. Deleting offers undo, not a confirmation dialog.
- **Selected task:** primary outline, plus a floating toolbar in the Someday bar.
- **Command menu:** blurred backdrop. Finds tasks, runs commands, goes to a typed date, or adds what was typed.
- **Search** covers every task, open or done, on any day or list: name, notes, steps and links. Last changed first; a repeat shows once. Adding stays on top, but `Enter` opens the best match and `Ctrl+Enter` adds.
- **Jump to a date:** the month's name opens a calendar (`G` then `C`). "Move to" takes any typed date and has the same calendar. In details, the day at the top opens "Move to".
- **Shortcuts dialog:** two columns of key rows and a "Got it" button.

## Tasks
- Adding: type, Enter, stay ready for the next. On a day new tasks go above completed ones. `# ` makes a section heading. URLs become links.
- **Add below.** With a task selected, `N` opens a field right under it, and each new task goes under the last, until `Esc` or it is left empty. On the phone a small `+` sits on the selected task's lower edge, and the composer says "Below Laptop". Under a heading it goes first in the group, and a folded one opens. A typed date still wins. Nothing selected, or a day's done task: at the end.
- **Several lines.** `Shift+Enter` starts a new line; on the phone Enter does, and only the button adds. With more than one line a small choice shows: "3 tasks" or "One task". With a keyboard each names its key (`Enter`, `Ctrl+Enter`) and a click adds right away; on the phone one is picked and the red button says "Add 3" or "Add 1". Pasted lists lose their bullets, numbers and boxes, each line's own date counts, and Undo takes them all back. One task keeps its line breaks. Over 500 letters it can only be split.
- **Typed dates.** Written as people say them: `tomorrow`, `on 28 dec`, `28/12` (day first), `next friday`, `in 3 days`, `on the 5th`, `end of month`. The phrase is highlighted in teal as it is typed, a small hint says where the task will go, and the phrase leaves the name when saved. A typed date wins over the day or list it was typed in. Repeats work the same way. It works when adding (days, Someday, phone, Ctrl K) and when editing in place.
- **Typed times** set a reminder: `5pm`, `at 5 pm`, `5:30pm`, `17:00`, `noon`. They need am, pm or 24-hour form: "at 5" stays text, because it could be either. A time alone means its next one, today or tomorrow. It shows as a small bell and time after the name. Ranges ("5pm to 6pm") stay text.
- **Backspace right after a highlight** turns it back into plain text; the next one deletes. Phrases already saved in a name are left alone when it is edited.
- When a task goes to a day that is not on screen, a short message says so and offers to show it.
- **Headings fold.** A heading owns the tasks below it (on a day, the open ones), up to the next heading. Folded, it shows only its name and a count chip; the day's total does not change. The fold button appears on hover; `Space` folds the hovered or selected heading; on touch every heading has an arrow at its end, and it or the line folds, while the name selects (user, 2026-12-30: folding from the toolbar was never found). There a folded one also says how many are done, like `1/7`, and the phone's list menu has Fold all. A folded heading moves with its tasks. Adding or moving a task into a folded group opens it. Deleting a heading keeps its tasks. Works in Someday too.
- Click the text to edit. Enter saves, **Escape cancels** (TeuxDeux saves).
- On a day, completing moves a task to the top of the completed group. **[change]** In a Someday list it stays where it is, crossed out under its heading: a list is a checklist, and packing lost its groups (user, 2026-12-30). No setting for it. Reopening puts a task back where it was, everywhere.
- Unfinished tasks from past days roll over to today, marked "from Tue".
- **[change]** After several days away, do not drop the whole pile on today. Say "Good to see you. Want to start fresh?" and offer to keep it on today or move it to Someday. Suggested by Claude; how many days counts as away is decided while building.
- The time, repeat, steps, notes and resources are small muted icons at the end of the task's text, never on a line of their own. A link already in the name gets no icon. Full content is in details.
- Hover shows a small pill with details and delete. Text fades out beneath it instead of colliding.
- Highlighted tasks use a softened tint of their own text colour for the checkbox.
- **Details panel**, over a light blur and dim. Name, notes and steps read as one page without boxes. Remind me, Repeat and Highlight are rows with a tonal icon and a coloured value chip. Inside, the choices are chips; each highlight chip keeps its own colour, with a ring when picked. They open independently, and they stay that way between tasks. The next dates sit in a teal box. Arrows or `J`/`K` go to the previous or next task in the same list. `Esc` leaves a field first, then closes.
- **Resources:** links in details, one per row: site icon, label, quiet domain. Pasting adds the link and selects a suggested label to type over. Rename and remove on hover, or under `⋮` on touch. Links typed in the task name show here too. Only http and https are accepted.
- Site icons are bundled for well-known sites, with a coloured first letter for the rest. No request is made to the site or an icon service.
- On Android, links to sites with a well-known app (YouTube, Spotify, Instagram, Reddit, X, LinkedIn, GitHub) open in that app, or in the browser when it is not installed. The list is in `src/domain/tasks/links.ts`.
- Long notes are cut to about four lines. First click shows all, the next one edits.
- Details opens right (default), left or centre, chosen in Settings. Always a bottom sheet on the phone.
- **Sheets on the phone** have a small grip and drag down to close, from anywhere that is not itself scrolled. Tapping the grip closes too. A short drag springs back. Pulling down never refreshes the page while a sheet is open.
- **[change]** Notes support full Markdown in the real app. The mock only does the basics below.
- **Notes:** `**bold**` (`Ctrl+B`), `- ` lists and links, shown formatted until clicked. Saved while typing.
- Left out on purpose: priority, labels, comments, location, deadlines.

## Repeating tasks
- Set in details, or typed while adding: `every day`, `every weekday`, `every weekend`, `every 2 weeks`, `every mon, thu`, `every month`. A hint shows what was understood before saving.
- A typed repeat starts on its first real day: "every mon, thu" typed on a Tuesday starts on Thursday, and nothing lands on Tuesday. It can start and end: `every day starting monday until 31 dec`. `until march` is up to the end of February; `until end of march` is all of it.
- Daily, weekdays, weekly (set days), monthly or yearly, with an interval. Details shows the next three dates.
- **Weekly goals:** `twice a week`, `once a week`, `3x a week`, for things that matter weekly but not on which day (user, 2026-12-24: set days "never worked with me"). It stays on today, one turn at a time, with a quiet "1 of 2" ("this week" when it is only once). Ticking one brings the next, also on the same day. After the last it is gone until Monday, when it starts over; nothing carries over. Not doing it on a day is not a miss: Check-in counts what is left once the week is over, and never for the week it was added in. In details: Weekly, then "Any day". `every week` still means the same weekday.
- Changing the repeat rule affects this one and later ones. Completing or deleting affects only this one.
- **[change]** Moving one to another day moves only that one, and it stays part of the series. The mock detaches it.
- **[change]** Renaming one asks: "Just this one" or "This and later ones".
- **[change]** Notes, highlight, steps and links changed on one day are saved for that day only. Details then asks "Saved here. Later ones too?": "Just this one" or "This and later ones". Only what was just changed goes along, step by step, so an extra step for today never follows. Ticking a step asks nothing. Doing nothing means just this one.
- A change to later ones reaches days that were already opened, except where that day has its own version. Days already ticked, moved or deleted never come a second time.
- **[change]** Missed repeats do not pile up: only the latest one stays, and finishing it goes to the next future date. When today has its own, the missed one stays on its old day, so nothing is there twice, and last night's can still be ticked after midnight.
- Someday tasks cannot repeat until they are put on a day.

## Reminders
- A notification on the phone or laptop, even when Magpie is closed. Turned on per device in Settings; the times are the same everywhere. Needs sign-in.
- **Three kinds,** each with its own switch: tasks with a time, "Good morning" (8:30am, how the day looks), "End of the day" (9:30pm, an invitation to shape tomorrow, and it opens tomorrow).
- **Voice:** a friend, never a manager. "It's 5pm, whenever you're ready." Never "overdue", "missed" or a streak. An empty day: "Nothing planned today. Enjoy the space." All the words are in `src/domain/reminders/words.ts`.
- **Buttons:** Done, and In an hour (it moves the task's time). They work with the app closed.
- More than three at once become one notification.
- A reminder that could not be sent on time still comes for up to two hours, then it is let go. A task already done, moved or deleted stays quiet, and so does a time that had passed when it was typed.
- Times are typed as people say them: `5pm`, `at noon`, `17:00`, `tonight at 8`, `tomorrow morning at 7`, `in 2 hours`, `in half an hour`. "At 5" could be either half of the day, so the hint offers `5am` and `5pm` to tap. Not answered, it stays text.
- `8am and 8pm` makes one task for each time, so each can be ticked. The hint says so: "8am and 8pm: 2 tasks". "8am or 8pm" stays text.
- When an unfinished task rolls over to the next day its time goes, so nothing buzzes about the same task day after day.
- In details, "Remind me" has a few usual times and an exact one. Exact times use the phone's own clock on the phone, and a time wheel on tablets and desktops; the wheel saves only when "Set 6:55pm" is pressed. On a repeat it changes this one and later ones.
- The first time a task gets a time while reminders are off, a short message offers to turn them on. Once per device.

## Check-in
One page that says how the week is going and lets you do something about it. Tasks only. Honest in what it says, kind in how. From `mocks/tasks-9.html`.

- **The panel** answers first, in its colour: red "Too much on your plate" or "Not much got done", blue "A steady week", green "You really showed up", amber for the first seven days, when it says nothing about you yet. Under it: done out of picked, a wave, each day, and last week by the same day.
- **Today is never judged**; there is still time. On a Monday the page looks at all of last week.
- **Picked** is every task a day started with. Moving one before its day starts costs nothing, and neither does moving one added the same day. Once the day started, leaving it undone or moving it away counts as missed for that day. Done later counts for the day it was done. Dropping a task keeps the days it was already missed on. Headings and Someday never count.
- **The verdict:** 85% done is strong, 70% is steady. Under that it is too much when days held a lot for you, else a slow week.
- **Tasks that keep moving:** missed three times or more, one card at a time, with a badge that gets spikier. Do it today, Another day, Someday, Drop it. Any of them settles it until it is missed again.
- **The next seven days** as piles under one limit: green done, grey to do, red over the limit. Tap a day, tap what can wait, pick where it goes; every day says how full it would get. The cards and the piles are the same tasks.
- **The limit** is the size of day after which your own days (last eight weeks) stop getting finished. 5 until they say otherwise, never under 3.
- **When all is sorted** the panel turns green and one handful of shapes is thrown, once. After a strong week there is a quote for the day (`src/domain/check-in/quotes.ts`: only lines found in a page that names the book or episode) and a small dare for whoever wants more.
- **Motion:** the waves always travel in place, only the main number counts up, a moved task glides from pile to pile. Reduced motion stops all of it.

## Undo **[change]**
`Ctrl+Z` reverses any change to tasks or lists: add, edit, complete, move, delete, repeat. The mock only undoes deletes.

## Keyboard

| Key | Action |
|---|---|
| `H` `J` `K` `L` or arrows | Move selection |
| `Shift+J` / `Shift+K` | Move the task down / up **[change]** |
| `Shift+H` / `Shift+L` | Send the task to the previous / next day **[change]** |
| `X` `E` `N` | Complete, edit, new (below the selected task) |
| `D` `R` `M` `C` | Details, repeat, move to, highlight |
| `Space` | Fold or unfold a heading |
| `Del`, `Ctrl+Z` | Delete, undo |
| `T`, `1` `3` `5`, `S` | Today, days shown, Someday size |
| `Ctrl+K`, `?` | Command menu, shortcuts |
| `G` then `C` | Jump to a date |
| `G` then a letter | Go to a page (see Navigation) |
| `Enter`, `Esc` | Save, cancel or close |

Single keys never fire while typing.

## Screen sizes
- It is a web app (PWA), not a native Android app, so every size must work.
- Up to 760px wide, or 480px tall (phone on its side): phone layout. On touch it is the screen's height that counts, so a keyboard never turns a tablet into a phone. Up to 1180px: at most 3 days. Above: up to 5.
- Nothing may depend on hover where there is no mouse.

## Settings
A page of its own: account, reminders, dock and rail items, sounds and vibration, theme (system, light, dark), details position (not on the phone), your data, and About (the landing page, feedback as a GitHub issue, and GitHub). Later options go here too.
- **What's new,** under About: a page with a picture and a sentence or two for each thing that needs explaining, in the words of the device it is read on. Small fixes stay out; the releases on GitHub have everything. After an update one short message offers it, once for all devices and never to someone who just started; a dot stays in Settings until the page is opened. New ones go on top in `news-items.tsx`, with a new id in `news.ts`.
- **Reset all data** clears every task, repeat and list on all devices, after asking once, with undo. Name, photo and settings stay.
- **Restore from a file** brings back what is missing or deleted from a "Download everything" file, after asking once, with undo. What is there now stays as it is, so an old file never undoes newer work.
- **Signing in** never loses your place: leaving to read the email, or a reload, comes back to the code step.

## Phone
- **Header, one row:** month and year, Today (only when away), avatar for Settings. Week strip below. No theme switch.
- **Week strip:** seven days, the one shown in the middle and round. It slides like a wheel: each day passing the middle is felt, the one left there is shown, a flick goes a week. Tasks can be dropped on it.
- **Days:** one day at a time. Swiping anywhere but on a task (the header of the day, headings, empty space) moves the page with the finger, with the next day right beside it; let go early and it goes back. The week strip slides along with it. The day runs to the bottom edge, behind the dock.
- **Someday:** an index of big list names grouped by tab, with quiet counts. The lists of a tab are one connected group. Hold a list to drag it, within its tab or to another; Move to in its menu opens a sheet. Tabs are reordered on the laptop. Tap a list to open it full screen: back, name, count and `⋮` in one row; tapping the name opens the menu too. An empty list says "Room for an idea".
- **Search** is on Someday. It is a page of its own that only finds tasks; commands and their keys belong to a keyboard.
- **Adding:** `+` opens a composer on top of the keyboard, set to the day or list you are on. What is behind stays readable, so you see tasks land. A chip changes where it goes, with the same choices as Move. It stays open for the next one.
- **Selecting a task** (tap, or hold and let go) swaps the dock for the task toolbar. Back, or tapping empty space, brings the dock back. Tapping the task again opens its details, where the name can be changed. With a mouse, clicking the text again edits it in place.
- **The task toolbar** has the dock's shape: Tomorrow (Next day on a later day), Move, Details, Delete in the bar, and Done where `+` was. Reopen on a done task, nothing on a heading. **Move** opens a sheet: Today, Tomorrow, Next week, the Someday lists, then a calendar.
- **Swipe a task left** for Move and Delete, in days and in Someday lists. All the way deletes it, with Undo; letting go before that point does not. One task at a time; a tap anywhere puts it back. A sideways swipe that starts on a task is always the task's, never the day's.
- **Hold a task to drag it,** within the day or list, or onto a day in the week strip.
- **Sheets are the only dialogs for picking:** composer, Move, calendar, details. All close the same way, always downwards: drag, the grip, a tap outside, back. Swipe a calendar to change the month.
- **Details** has the place, delete and close on top; no arrows to other tasks and no footer.
- **Choices use the whole width.** Times, repeat and highlight are the same chips as on the desktop, sharing it equally. Weekdays and theme are one connected group: round outer ends, 6px inside, the picked one round.
- **Back closes the top layer first,** a selection included. Days is the start: going to it from the dock goes back to it, so back on Days leaves the app. Tapping the active dock item goes to its start: today, or the index. Settings is a page to step into, with no dock.
- **The keyboard** pushes the page up; sheets sit on it and the dock steps aside.
- **Messages** sit above the dock, or at the top while a sheet is open, never over what the thumb needs. Swipe them away.
- **Vibration** (Android, off in Settings): a light tap for every choice, a notch for each day, drop place or closing point passed, a firmer one when a task is picked up, and its own pattern for done, add, move and delete. Sound only for the last group.
- **Pressed** things take a light layer of their own text colour, and shapes change. Never the browser's grey flash.
- Task text is 16px. Touch targets at least 48px, except calendar days and weekday letters (as wide as fits) and dock items on narrow phones with all five on. No keyboard hints.

## Accessibility
Readable contrast in both themes, visible focus, real labels on icon buttons, and nothing that only works by dragging.
