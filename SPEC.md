# TeuxDeux Clone — Reverse-Engineering Audit & Technical Specification

> **Reference only.** This describes the original TeuxDeux. Where it differs from `DESIGN.md` or `TODO.md`, those win. Section 13 (Next.js + Supabase architecture) is superseded by `TODO.md`.
>
> **Phase 1 Deliverable** — Derived from live inspection of `https://teuxdeux.com/home` and `/settings/*` (DOM structure, CSS tokens, interactive state transitions, keyboard behavior, and `/api/v4` network requests/responses).
>
> **Target Stack:** Next.js (App Router), Supabase (PostgreSQL, Auth, Realtime/Storage), and **Material 3 Expressive** design language.

> **Verification pass (2026-12-10, live web app, 3-column dark mode).** Lines tagged **[corrected]** or **[added]** replace or extend the original audit.
> - **Confirmed live:** inline creation, insertion above completed tasks, `~~strike~~` not parsed, `every weekday` parsed, `every 3 days` not parsed, drag within a day and across days, snap above completed, recurring detach on drag/edit, past-day tasks created done, rollover on reload, `Ctrl+Shift+Z` restore and `Ctrl+Z` no-op, Preferences options.
> - **Not re-tested (original audit only):** details drawer, search, Focus Mode, holidays, list/tab CRUD, dragging to/from Someday, recurring modal and series edit/delete, responsive breakpoints, light mode, midnight rollover without a reload, remaining shortcuts and API schemas.

---

## 1. Executive Summary & Core Product Model

TeuxDeux is a single-screen, keyboard-friendly daily planner organized around two synchronized spatial zones:
1. **Top Zone — Multi-Day Horizontal Calendar Grid:** A continuous 21-day sliding window of daily columns centered on Today (or Yesterday), supporting `1` (Focus Mode), `3`, `5` (default), or `7` visible columns on desktop (`>= 769px`) and `1` responsive column on tablet/mobile (`<= 768px`).
2. **Bottom Zone — "Someday" Lists (Tabbed Kanban Columns):** A collapsible horizontal strip of custom undated lists grouped into named **List Sets (Tabs)**, sharing identical task interaction, Markdown, highlighting, details, and drag-and-drop semantics with daily columns.

Core behavioral invariants that define TeuxDeux's UX:
- **Zero-friction inline entry:** Every column ends with an always-ready inline input row; pressing `Enter` creates the task and keeps focus in a fresh blank input immediately below.
- **Incomplete-above-completed ordering:** New, swept, or dragged incomplete tasks are always kept above completed (`done = true`) tasks within a column.
- **Automatic overdue rollover ("Sweep"):** Incomplete tasks from past dates automatically move forward to Today on session load / midnight boundary in the user's IANA timezone, preserving insertion above Today's completed items and incrementing `total_days_swept`.
- **Materialized recurring series with clean detachment:** Recurring rules (`RRULE`) materialize concrete `Todo` rows across a rolling horizon; completing or deleting one instance affects only that date, while editing text or dragging an instance across dates silently detaches it from the series.

---

## 2. Application Shell & Layout Architecture

### 2.1 Top-Level DOM Hierarchy (`/home`)
```text
#root
└── .app-layout
    ├── header.app-header.authed.app-header--authed [role="banner"] (height: ~48px)
    │   └── .app-header__container
    │       ├── .app-header__item--search
    │       │   ├── button ("Search")
    │       │   └── button.ui-button.app-header__btn.ui-button--bold ("Today", conditional)
    │       ├── .app-header__item--logo
    │       │   └── .app-logo (button "TeuxDeux" -> Notifications dropdown)
    │       └── .app-header__item--toolbar
    │           └── .ui-segmented-control.ui-segmented-control--app-header
    │               ├── Jump Backward Page ("Jump by 3" | "Jump by 5" | "Jump by Week")
    │               ├── Step Backward 1 Day ("Jump by Day")
    │               ├── Step Forward 1 Day ("Jump by Day")
    │               ├── Jump Forward Page ("Jump by 3" | "Jump by 5" | "Jump by Week")
    │               └── Calendar Picker ("Calendar")
    ├── main.main (.main--expanded | .main--collapsed)
    │   ├── .app.app--primary > .app__list > .grid-wrapper[role="grid"]
    │   │   └── [role="row"] -> 21 × .grid__item.drop-sortable
    │   ├── .someday-toolbar (height: 40px, fixed — not vertically draggable)
    │   │   ├── button.ui-button--someday-collapse
    │   │   └── .someday-list-tabs (Manage tab menu, List Set tabs, New Tab "+")
    │   └── .someday-list-section (SimpleBar .simplebar-scrollable-x; hidden when .main--collapsed)
    │       └── .app--secondary > .app__list.app-list--secondary > .grid.grid--secondary[role="row"]
    │           ├── N × .grid__item.grid__item--secondary[id="someday-list-{id}"]
    │           └── Trailing "+ New List" slot (.ui-button--add-list)
    └── footer.app-footer (height: 44px)
        └── .app-footer-toolbar
            ├── Left:   Preferences, Recurring Todos
            ├── Center: Column Partition ("1" Focus, "3", "5", "7"), Display Mode (Light/Dark)
            └── Right:  Recently Deleted (conditional when session trash non-empty), Plan/Trial CTA, Settings Menu, Help ("?")
```

### 2.2 Root `<html>` State Classes & CSS Custom Properties
TeuxDeux reflects global visual preferences directly on `<html>`:
- Column partition: `grid-column-partition--3` | `grid-column-partition--5` | `grid-column-partition--7`
- Ruled lines: `hide-lines--false` | `hide-lines--true`
- Spacing density: `space--small` | `space--medium` | `space--large`
- Font size: `fz--small` | `fz--medium` | `fz--large`
- Layout mode: `fixed-layout-mode--true`
- Feature flags: `feature--timezone_selectors`, `feature--todo_details`

Theme custom properties injected on `<html>`:
- **Light Mode (default accent `#E10061`):**
  ```css
  --custom-color: #E10061;
  --custom-color-text: #FFFFFF;
  --custom-color-highlight: #E10061;
  --custom-color-red: 225;
  --custom-color-green: 0;
  --custom-color-blue: 97;
  --custom-color-day-label: #FCE6EF;
  ```
- **Dark Mode (`#E10061`):**
  ```css
  --custom-color: #E10061;
  --custom-color-text: #FFFFFF;
  --custom-color-highlight: #FF86C1;
  --custom-color-red: 225;
  --custom-color-green: 0;
  --custom-color-blue: 97;
  --custom-color-day-label: #351F2A;
  ```

---

## 3. Multi-Day Horizontal Column Grid & Navigation

### 3.1 21-Day Sliding Window & Column Anatomy
- **Sliding Buffer:** The grid mounts **21** `.grid__item.drop-sortable` columns centered around the active anchor date (e.g., 5 hidden/off-screen columns left, 1 off-screen immediate left, 3/5/7 visible viewport columns, and trailing off-screen right columns).
- **Off-Screen Optimization:** Buffered columns outside the active viewport range carry `.todo.todo--offscreen` with deferred body population until scrolled/stepped into view.
- **On-Demand Fetching:** Stepping past the loaded 21-day buffer triggers:
  - `GET /api/v4/workspaces/{workspaceId}/todos?since=YYYY-MM-DD&until=YYYY-MM-DD`
  - `GET /api/v4/workspaces/{workspaceId}/day-labels/for-date-range?since=YYYY-MM-DD&until=YYYY-MM-DD`

### 3.2 Day Column Header & Visual States
Each column `.todo` contains:
- `header.todo__header`:
  - `.todo__labels`: Optional holiday badges & user-defined custom day labels.
  - `.todo__header__text`:
    - Date sub-label formatted `MMM D, YYYY` (uppercase, e.g., `DEC 10, 2026`). **[corrected]** The order varies, probably by browser locale: `10 DEC 2026` was also observed.
    - `<h2 class="todo__title">` uppercase weekday (`THURSDAY`).
- **Temporal State Classes:**
  - **Today:** `.todo.todo--current` — weekday title and accent indicator styled with `--custom-color` (`#E10061` default).
  - **Past Days:** `.todo.todo--past` — muted/dimmed header typography.
  - **Future Days:** `.todo` — standard foreground heading.
- **Column Body (`.todo__body`):**
  - Ordered list (`<ol>`) of `li.todo__list-item.day.draggable` rows followed by ruled background lines and a trailing `li.todo__list-item.is-editing` blank creation row.

### 3.3 Navigation Controls & Calendar Popup
- **Header Segmented Controls:**
  - Single-day step (`<` / `>`): shifts anchor date by `±1` day (`[`, `]`).
  - Page jump (`<<` / `>>`): shifts by the active column partition count (`Jump by 3` = `±3` days, `Jump by 5` = `±5` days, `Jump by Week` = `±7` days; keyboard `Ctrl+[`, `Ctrl+]`).
- **Edge Controls [added]:** Day and page arrows also appear at the far left and right edges of the grid, beside the day headers, while the pointer is over the grid.
- **`Today` Jump Button:**
  - Hidden when the leftmost anchor matches the user's `Start on` preference (`Today` or `Yesterday`).
  - Appears in `.app-header__item--search` as `button.ui-button.app-header__btn.ui-button--bold` whenever navigated away from the default anchor; clicking (or `Ctrl+Shift+H`) snaps back to Today and hides the button.
- **Calendar Popup:**
  - Triggered by the `Calendar` icon in `.app-header__item--toolbar`.
  - Renders a floating month grid (`MMMM YYYY`, `Su Mo Tu We Th Fr Sa`), `<` / `>` month arrows, dimmed adjacent-month days, and Today highlighted in `--custom-color`. Clicking any date anchors the grid on that date.

### 3.4 Column Modes & Focus Mode (`1` Column)
- **Footer Partition Selector:** `1 | 3 | 5 | 7` buttons in `.app-footer-toolbar`.
- **Focus Mode (`1`):**
  - Opens a full-screen `<aside>` overlay anchored on Today with:
    - Top-left `ESC` exit button.
    - `TEUXDEUX` header.
    - Built-in **Pomodoro Timer** with presets: `15:00`, `25:00`, `30:00`, `45:00`, and `Start` (plus Pause/Reset when running).
    - Single centered Today task card (full inline CRUD, completion, formatting).
    - Bottom `"show available themes"` drawer listing **10** Focus Modes fetched from `GET /settings/focus-modes` (`Light`, `Dark`, `Accent Color`, plus 7 photographic/illustrated background themes).
    - Footer partition switcher (`1 | 3 | 5 | 7`), Display Mode toggle, and theme-picker toggle.

### 3.5 Responsive Breakpoints
Measured continuously from `1600px` down to `375px`:
- **`>= 769px` (Desktop & Landscape Tablet):**
  - Preserves selected `3`, `5`, or `7` column grid; column widths scale fluidly (e.g., in 5-col mode: `~309px` at `1600px` → `~277px` at `1440px` → `~245px` at `1280px` → `~194px` at `1024px` → `~143px` at `769px`).
  - Footer displays `1 | 3 | 5 | 7` controls; Someday section displays matching multi-column widths.
- **`<= 768px` (Portrait Tablet & Mobile — exact breakpoint at `768px`):**
  - `1 | 3 | 5 | 7` partition buttons are hidden from the footer.
  - Daily grid switches to a **single-column** full-width layout (`100%` minus gutter).
  - Someday section switches to a **single-column** full-width list with horizontal swipe/scroll between lists.
  - Top header keeps Search, `TODAY` (when off-anchor), Logo, `<< < > >>`, and Calendar cleanly without overflow down to `375px`.

---

## 4. Task Interactions, Markdown, Formatting & Details

### 4.1 Inline Task Creation
- **DOM:** Bottom row of `<ol class="todo__body">` is `li.todo__list-item.is-editing > .todo-content.todo-content--create > .todo__label > .todo-input-wrap > input[type="text"][data-testid="todo-input"].todo__input`.
- **Submission (`Enter` or `Shift+Enter`):**
  - Input is single-line (`<input type="text">`), so `Shift+Enter` submits identically to `Enter`.
  - Blank / whitespace-only submit is a **no-op** (zero API calls).
  - Optimistically assigns client ID (`cid`, e.g. `"cid-1"`) and inserts the task **at the end of uncompleted items** (immediately above any `.is-done` tasks in that column).
  - Clears the creation input and **retains focus** so rapid consecutive entry works seamlessly.
  - Calls `POST /api/v4/workspaces/{workspaceId}/todos` (or creates a `recurring_todo` if an NLP recurrence suffix is matched — see §7.2).
- **`Escape` during creation [corrected]:** **Saves** the draft as a task (`POST /todos`) and leaves the input. It does not discard.

### 4.2 Hover State & Task Action Controls
- **Idle Row:**
  ```html
  <li class="todo__list-item day draggable" data-todo-id="{id}" tabindex="-1">
    <div class="todo-content" data-testid="todo-content">
      <div class="todo__checkbox-wrapper">
        <input id="{id}" type="checkbox" class="todo__checkbox">
      </div>
      <div class="todo-content__text">...</div>
      <!-- Optional if has_details === true: .todo__details-indicator -->
    </div>
  </li>
  ```
  - When unhovered, `.todo__checkbox-wrapper` sits in the left gutter visually occluded by `.todo-content__text`.
  - If `has_details === true`, a subtle note indicator icon remains visible on the right even when unhovered.
- **Hovered Row:**
  - Reveals the completion checkbox on the left and injects `<div class="todo-buttons">` on the right:
    1. *(If recurring)* `.todo-buttons__button.todo-buttons__button--recurring` (`#recurring-icon`)
    2. `.todo-buttons__button.ui-button--details` (`#note-icon` — opens Details drawer)
    3. `.todo-buttons__button.ui-button--delete` (`−` icon, becoming `×` on hover — deletes task) **[corrected]**
  - No explicit "Move to tomorrow" button or visible drag-handle icon exists on task rows; dragging operates directly on `<li class="draggable">`.

### 4.3 Inline Editing
- Clicking `.todo-content__text` (but **not** clicking an `<a>` link inside it or the checkbox) enters inline edit mode (`input[data-testid="todo-input"].todo__input`).
- **`Enter` or `Blur`:** Persists edited text via `PATCH /api/v4/workspaces/{workspaceId}/todos/{todoId}` (skipped if text is unchanged).
- **`Escape` [corrected]:** **Saves** the edit (`PATCH`) and exits edit mode. It does not revert.
- **Empty Text + `Enter`:** Automatically **deletes** the task (`DELETE /api/v4/workspaces/{workspaceId}/todos/{todoId}`).

### 4.4 Completion, Strikethrough & Celebrations
- Clicking `.todo__checkbox` toggles completion (`POST /api/v4/workspaces/{workspaceId}/todos/{todoId}/state`).
- **On Complete (`done: true`):**
  - `<li>` receives `.is-done` (strikethrough + muted opacity).
  - Task moves to the **top of the completed block**, directly below the last incomplete task, so the most recently completed is first **[corrected]**.
  - If **Celebrations** preference is enabled, plays Lottie check animations (`check-1.lottie` through `check-6.lottie`) and/or celebration GIFs (`parachuting_cat@2x.gif`, `parachuting_doggo@2x.gif`).
- **On Uncomplete (`done: false`) [corrected]:** Removes `.is-done` and **moves** the task to the bottom of the incomplete tasks, above all remaining completed ones.
- **"Hide Completed To-dos" Preference:** Immediately filters `.is-done` items from rendered columns in client state without altering server data.

### 4.5 Inline Markdown Syntax & Rendered Output
| Raw Input | Row Class Modifier | Rendered `.todo-content__text` DOM / Behavior |
|---|---|---|
| `*italic*` or `_italic_` | *(standard)* | `<em>italic</em>` |
| `**bold**` | *(standard)* | `<strong>bold</strong>` |
| `***bold italic***` | *(standard)* | `<em><strong>bold italic</strong></em>` |
| `` `code` `` | *(standard)* | `<code>code</code>` |
| `~~strike~~` | *(standard)* | **Not parsed** — renders literal `~~strike~~` |
| `<https://example.com>` | *(standard)* | `<a href="https://example.com" target="_blank" rel="noopener noreferrer" tabindex="-1">https://example.com</a>` |
| `https://example.com` (bare URL) **[added]** | *(standard)* | Auto-linked |
| `[Label](https://example.com)` | *(standard)* | `<a href="https://example.com" target="_blank" rel="noopener noreferrer" tabindex="-1">Label</a>` |
| `# Subheader` | `.is-heading` | `<h5>Subheader</h5>` (styled uppercase section header; checkbox occluded) |
| `---` | `.is-divider` | `<hr>` (dashed horizontal rule; hover delete/details still available) |
| `- bullet` / `1. item` | *(standard)* | **Plain text** (no `<ul>`/`<ol>` list parsing or multi-line support inline) |

### 4.6 Floating Inline Formatting Toolbar & Task Highlights
- **Trigger [corrected]:** Appears below the row only when **text is selected** in the input. Focus alone does not show it (checked on inline edit).
- **DOM:** `.formatting > .formatting__toolbar[data-testid="toolbar"]`
- **Controls:**
  1. **Bold** (`data-testid="format-bold"`): wraps selection in `**...**`.
  2. **Italic** (`data-testid="format-italic"`): wraps selection in `_..._`.
  3. **Subheader** (`data-testid="format-header"`): toggles `# ` prefix.
  4. **Highlight Dropdown** (`button.ui-button--highlight-color` / `data-testid="highlight-dropdown-toggle"`): opens `[data-testid="highlight-dropdown-menu"]` with 4 color options:

| Label | `highlight_identifier` | API `highlight_color` | Rendered `--todo-highlight-bg-color` | Rendered `--todo-highlight-color` |
|---|---|---|---|---|
| **Blue** | `"blue"` | `"e5f1ff"` | `#D3E8FF` (`rgb(211, 232, 255)`) | `#000000` |
| **Red** | `"red"` | `"ffdbdc"` | `#FFDDDF` (`rgb(255, 221, 223)`) | `#000000` |
| **Green** | `"green"` | `"dbf5ea"` | `#C3EFDD` (`rgb(195, 239, 221)`) | `#000000` |
| **Yellow** | `"yellow"` | `"fff2cc"` *(or equivalent)* | `#FFE39C` (`rgb(255, 227, 156)`) | `#000000` |

  - **[added]** Highlights differ in dark mode: yellow renders as `#9B7005` with `#000000` text. The table values are for light mode; other dark values not captured.
  - Clicking a swatch calls `POST /api/v4/workspaces/{workspaceId}/todos/{todoId}/highlight` and applies `.is-highlighted` + CSS variables on `.todo-content`.
  - Clicking the already-active swatch clears the highlight (`highlight_color: null`, `highlight_identifier: null`).
  5. **Link** (`data-testid="format-link"`): wraps selection in `[selectedText](url)`.

### 4.7 Task Details Drawer (`todo_details` / Rich-Text Notes)
- **Trigger:** Clicking `.ui-button--details` fetches `GET /api/v4/workspaces/{workspaceId}/todos/{todoId}` and opens `.sidebar__main.sidebar__main--narrow.sidebar__main--details`.
- **Close:** `Escape` or clicking outside the drawer.
- **Sections:**
  1. **Header (`.details-header`):**
     - Completion checkbox (`.todo__checkbox--details`) synced with task `done` state.
     - Read-only task title (`.sidebar__heading--tight > div`).
     - Read-only date/list reference (`.todo-details-ref > span`, e.g., `"Dec 10, 2026"`).
     - *(Highlight colors and recurrence controls are intentionally NOT in Details; they live in the inline toolbar and Recurring drawer respectively.)*
  2. **Rich-Text Editor (`.rteditor`, Lexical `data-lexical-editor="true"`):**
     - Fixed Toolbar (`.formatting--rteditor`):
       - Bold (`.formatting__action--format-bold`)
       - Italic (`.formatting__action--format-italic`)
       - Insert link (`.formatting__action--format-link`)
       - Insert checklist (`.formatting__action--format-checklist` -> `<ul class="rteditor__list rteditor__list--unordered rteditor__checklist">` with `<li role="checkbox" aria-checked="false|true">`)
       - Image upload (`.formatting__action--format-image` -> `<input type="file">`)
     - Contenteditable body (`[data-testid="rteditor-contenteditable"]`):
       - `Tab` / `Shift+Tab` indents/outdents paragraphs & checklist items (`padding-inline-start: calc(40px * indent)`).
       - Raw Markdown tokens (like `**bold**` or `- bullet`) are NOT auto-parsed; formatting is applied via toolbar/shortcuts and persisted as a **Lexical JSON tree** under `details.contents.root`.
     - Auto-save status (`.rteditor__saved`): Displays `<time>Last saved Today ...</time>` and debounces `POST /api/v4/workspaces/{workspaceId}/todos/{todoId}/details`.

### 4.8 Deletion & Notes Confirmation Guard
- Deleting a task without notes (`has_details: false`) immediately fires `DELETE /api/v4/workspaces/{workspaceId}/todos/{todoId}` (`204`), shows a `"Recently deleted"` toast, pushes the item onto the session **Recently Deleted** stack, and reveals the trash button in the bottom-right footer.
- Deleting a task **with notes** (`has_details: true`) opens a blocking confirmation modal (`dialog.modal__container--dialog`):
  - Title: `"Are you sure?"`
  - Body: `"This to-do contains notes; you will not be able to restore notes once deleted."`
  - Actions: `Delete` / `Cancel`.

---

## 5. Drag-and-Drop Mechanics & State Invariants

TeuxDeux uses HTML5 Drag-and-Drop (`draggable="true"` / Pragmatic Drag and Drop `data-drop-target-for-element="true"`) across both daily columns and Someday lists.

### 5.1 Unified Reposition Endpoint
Every task drag operation persists via:
- `POST /api/v4/workspaces/{workspaceId}/todos/{todoId}/reposition` → `200 OK` returning updated `todo` (and updating sibling positions).

**Do not copy [added]:** after a cross-day drag, the target column's order changed on reload (`epsilon, Color code` became `Color code, epsilon`). The optimistic and persisted order disagreed. The clone must render the same order before and after a reload.

### 5.2 Behavioral Rules by Drag Type
1. **Within-Column Reorder:**
   - Dragging an incomplete task above/below another incomplete task updates `position` (0-based) for the moved item and affected siblings.
   - **Incomplete-above-Completed Invariant:** Attempting to drop an incomplete (`done: false`) task below a completed (`done: true`) task **snaps it immediately above** the completed block (does not allow mixing incomplete tasks beneath completed ones).
2. **Across Daily Columns (`Day A` → `Day B`):**
   - Updates `current_date` to target `"YYYY-MM-DD"`, ensures `list_id: null`, and sets `position` at the drop index.
   - If the moved task was part of a recurring series (`recurring_todo_id !== null`), dragging it to a different date **detaches** it (`recurring_todo_id: null`, `recurring_todo: null`).
3. **Day Column → Someday List:**
   - Sets `current_date: null`, `list_id: <targetListId>`, and `position` at the drop index.
4. **Someday List → Day Column:**
   - Sets `current_date: "<YYYY-MM-DD>"`, `list_id: null`, and `position` at the drop index.
5. **Someday List Column Reordering:**
   - `.grid__item--secondary` columns are themselves `[draggable="true"]` and can be reordered directly on the board OR via `.organizer__draggable` rows inside the `Manage lists in tab` modal.

---

## 6. Bottom "Someday" Lists & List Sets (Tabs)

### 6.1 Layout, Collapse & Scrolling
- **Toolbar (`.someday-toolbar`, `40px` height):**
  - **Not vertically resizable:** Dragging `.someday-toolbar` does not resize the vertical split.
  - **Collapse/Expand Toggle (`.ui-button--someday-collapse`):** Toggles `<main>` between `.main--expanded` (Someday visible) and `.main--collapsed` (Someday hidden, daily grid expands to fill vertical height).
- **Horizontal Scrolling (`.someday-list-section`):**
  - Powered by SimpleBar (`.simplebar-scrollable-x`, `overflow: scroll hidden`).
  - Renders list columns matching the active daily column width (`~287px` in 5-col desktop mode; full-width single column at `<= 768px`), followed by a trailing **`+ New List`** column card (`.ui-button--add-list`). When lists + New List exceed viewport width, horizontal scrolling activates automatically.

### 6.2 List Sets (Tabs) & `Manage Tab` Menu
- **Tab Bar (`.someday-list-tabs`):**
  - Each tab displays `.someday-list-tabs__name-text` + `.someday-list-tabs__number` (count of lists in that tab).
  - Active tab (`.someday-list-tabs__tab--active`) exposes a `⋮` trigger (`.someday-list-tabs__actions`) opening a 3-item dropdown:
    1. `Manage lists in tab`
    2. `Rename tab`
    3. `Delete all N lists`
  - **New Tab (`+`) Button:** Enforces plan-based max tab limits (e.g., disabled on Free trial at 2 tabs with `aria-label="Max number of tabs reached"`).

### 6.3 Someday List CRUD & Modals
- **Create List (`+ New List`):**
  - Opens `"Add list name"` modal (text input + `Create` button).
  - `POST /api/v4/workspaces/{workspaceId}/list-sets/{listSetId}/lists?expand=position,id` → `201 Created`.
- **Rename List:**
  - Clicking a Someday list's `<h2>` header directly on the board does **not** inline-edit it.
  - Renaming occurs via `Manage` → `Manage lists in tab` → `Edit List` icon → `"Edit list name"` modal (`Save` / `Cancel`).
  - `PATCH /api/v4/workspaces/{workspaceId}/list-sets/{listSetId}/lists/{listId}` → `200 OK`.
- **Reorder Lists:**
  - Dragging list columns on the board or dragging `.organizer__draggable` items inside `Manage lists in tab`.
- **Delete List:**
  - Triggered from `Manage lists in tab` → Delete icon.
  - If non-empty (or always as safety guard), displays confirmation dialog:
    - Heading: `"Woah now! Are you sure about this?"`
    - Body: `"Deleting this list will also delete all to-dos within it."`
    - Actions: `Delete` / `Cancel`.
  - `DELETE /api/v4/workspaces/{workspaceId}/list-sets/{listSetId}/lists/{listId}` → `204 No Content`.

---

## 7. Recurring Tasks Engine

### 7.1 Creation & Edit Modal UI
Opened from footer `Recurring Todos` drawer (`+ Create recurring to-do` / `+` FAB) or by clicking an existing `.recurring-todos-item` row:
- **Drawer Grouping:** Groups rules under `Daily`, `Weekly`, `Monthly`, `Yearly`, showing title, human-readable recurrence summary, and delete button.
- **Modal Fields:**
  - **Title:** `input[data-testid="todo-input"]`
  - **Repeat every (`fieldset.recurring-todo-config__period`):**
    - `interval`: `input[type="number"][data-testid="interval"][min="1"]` (default `1`)
    - `frequency`: `select[data-testid="frequency"]` using `rrule.js` numeric enum values:
      - `"3"` → `day` (`DAILY`)
      - `"2"` → `week` (`WEEKLY`)
      - `"1"` → `month` (`MONTHLY`)
      - `"0"` → `year` (`YEARLY`)
  - **Dynamic `Repeat on` (`fieldset.recurring-todo-config__options`):**
    - `day` (`3`) / `year` (`0`): Hidden.
    - `week` (`2`): 7-weekday multi-select checkboxes (`SU`, `MO`, `TU`, `WE`, `TH`, `FR`, `SA`), defaulting to the `Start on` day.
    - `month` (`1`): `select[data-testid="monthday-weekday"]`:
      - `"0"` → `Day <D>` (day of month, e.g., `Day 10`, `Day 31`)
      - `"1"` → `The <Nth> <Weekday>` (e.g., `The 2nd Thursday`, `The 5th Thursday`)
  - **`Start on`:** Inline `.DayPicker` popover on Create; **read-only** `Starting on` text on Edit.
  - **Footer Actions:** `Save`, `Cancel`, `View all`, plus `Delete all instances` (`[data-testid="delete"]`) in Edit mode.

### 7.2 Inline Natural Language Parser (NLP)
When creating a task inline in a daily column (`POST /todos`), TeuxDeux inspects trailing recurrence phrases. If matched, it **strips the phrase** from `text` and returns `{"recurring_todo": {...}}` instead of `{"todo": {...}}`:

| Suffix Phrase | Generated `RRULE` | Example Human Summary |
|---|---|---|
| `every day` | `RRULE:FREQ=DAILY` | `every day` |
| `every weekday` | `RRULE:FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR` | `every weekday` *(skips Sat/Sun; e.g. created Sat Dec 12 → first occurrence Mon Dec 14)* |
| `every week` | `RRULE:FREQ=WEEKLY` | `every week on <Weekday>` |
| `every other week` | `RRULE:FREQ=WEEKLY;INTERVAL=2` | `every 2 weeks on <Weekday>` |
| `every month` | `RRULE:FREQ=MONTHLY` | `every month on the <Nth>` |
| `every year` | `RRULE:FREQ=YEARLY` | `every <Month> on the <Nth>` |

**Unsupported by inline NLP** (saved as a normal one-off `Todo` with literal suffix preserved, `recurring_todo: null`):
- Single named weekdays like `every monday` **[added]**.
- Custom day counts like `every 3 days` (must be created via the Recurring Modal `interval: 3, frequency: "3"`).
- Multi-weekday lists like `every Mon, Wed, Fri` (must be created via the Recurring Modal `frequency: "2"` with `MO`, `WE`, `FR` checked).

### 7.3 Materialization Horizon & On-Demand Generation
- `recurrence_rule` stores an iCal string with `DTSTART` and an initial `UNTIL` bound:
  - Daily / Weekdays: ~1 month initial `UNTIL` (extended further on edit, e.g., ~3–4 months).
  - Weekly / Biweekly: ~8 weeks initial `UNTIL`.
  - Monthly: 1 year initial `UNTIL`.
  - Yearly: 2 years initial `UNTIL`.
- **Dynamic Extension:** Navigating forward past the initial `UNTIL` horizon triggers `GET /api/v4/workspaces/{workspaceId}/todos?since=...&until=...`, which dynamically materializes and returns future instances on demand.
- Grid rows render with `li.todo__list-item.day.is-recurring.draggable` and display the `#recurring-icon` indicator on hover.

### 7.4 Single Instance vs. Series Mutation Rules
| User Action | Target Scope | Network Call | Series / Detach Behavior |
|---|---|---|---|
| **Complete / Uncomplete** an occurrence | Single instance | `POST /todos/{id}/state` | Marks only that date's `todo.done`; other dates unaffected. |
| **Inline edit** text of an occurrence | Single instance | `PATCH /todos/{id}` | Updates silently (no "this vs all future" modal) and **detaches** (`recurring_todo_id: null`). |
| **Drag** an occurrence to another day | Single instance | `POST /todos/{id}/reposition` | Moves only that date's `todo` and **detaches** (`recurring_todo_id: null`). |
| **Delete** an occurrence on the grid | Single instance | `DELETE /todos/{id}` | Deletes only that date's `todo`; remaining occurrences stay. |
| **Edit rule** in Recurring drawer | Series | `PATCH /recurring/{id}` | Updates un-detached series instances across dates. |
| **Delete rule** in Recurring drawer | Series (uncompleted) | `DELETE /recurring/{id}` | Shows `"Are you sure?"` confirmation (`"Just to double-check, are you sure you want to delete this recurring todo?"`). Deletes all **uncompleted** attached instances; **preserves already-completed instances** (`done: true`) as standalone historical tasks. |

---

## 8. Auto-Rollover ("Sweep") & Timezone Handling

- **Past-Date Creation Rule:** Creating a task directly on a past column (`current_date < userToday`) creates it **pre-completed** (`done: true`) so it doesn't unexpectedly sweep immediately.
- **Incomplete Past-Task Rollover:**
  - Uncompleting a past-date task (`done: false`) leaves it on that past date during the active session (`total_days_swept: 0`).
  - On page reload / next session (and at midnight in the user's configured IANA timezone), the server automatically sweeps all uncompleted tasks with `current_date < userToday` forward to `userToday`:
    - `current_date` becomes `userToday`.
    - `total_days_swept` increments by the elapsed days swept.
    - Tasks are appended to the **bottom of Today's uncompleted tasks** (above any `.is-done` tasks).
- **No Manual Sweep UI:** There is no manual "Rollover" button on past columns or in Preferences.
- **`Start on` Preference (`Today` vs. `Yesterday`):** Client-side display shift only; setting `Start on: Yesterday` shifts the leftmost visible column to `userToday - 1` without disabling rollover.
- **Timezone Basis:** Account Preferences expose **420** IANA timezones (e.g., `Asia/Kolkata`, `America/New_York`); "Today" (`todo--current`) and rollover boundaries evaluate against the user's selected timezone.

---

## 9. Search, Notifications, Holidays & Custom Day Labels

### 9.1 Search Visor (`Ctrl+Shift+F` or Header Search Button)
- Opens `<aside class="theme modal modal--visor">` with `<input class="search__input" placeholder="Search for a to-do">`.
- Queries `GET /api/v4/workspaces/{workspaceId}/search/?q={query}`.
- Response groups matches across `todos`, `todo_details`, `recurring_todos`, `lists`, `list_sets`.
- **Result Rows:**
  - Daily tasks show rendered text + formatted date (`December 10, 2026`).
  - Someday tasks show rendered text + `List Set` → `List Name` metadata.
- **Click Action:** Closes visor, navigates/scrolls the board to the item's date or Someday list, and immediately opens that task in inline edit mode.

### 9.2 Notifications Dropdown (`TeuxDeux` Logo Button)
- Opens `.dropdown-menu` listing account/trial/system notifications (`GET /api/v4/account/notifications` & `GET /notifications`).

### 9.3 Holiday Subscriptions & Custom Holidays
- **Holiday Calendars (`Settings → Holidays`):**
  - Lists active subscriptions (`GET /day-labels/subscriptions`) plus an expandable accordion of **137** country calendars (`GET /day-labels/locales/2026`, with `country_code`, `flag`, `holidays[]`).
- **Custom Holidays (`+ Create custom holiday`):**
  - Modal fields:
    1. **Emoji picker:** Curated 5×4 grid of 20 emojis (`🎂 🎉 🎁 😍 😀 🫠 😛 🥲 🤑 😑 🙄 🤢 😵 👻 😼 🙊 💖 👋 🏝️ ⚡`).
    2. **Name:** `input[data-testid="editor-name"][placeholder="Custom holiday"]`.
    3. **Starting On:** `.DayPicker` date selector (no recurrence selector on custom holidays).

---

## 10. Keyboard Shortcuts, Focus Navigation & Undo Stack

### 10.1 Global Shortcuts (from Pro Tips)
| Shortcut | Action |
|---|---|
| `[` | Navigate 1 day backward |
| `]` | Navigate 1 day forward |
| `Ctrl + [` | Jump backward 1 page (`3`, `5`, or `7` days) |
| `Ctrl + ]` | Jump forward 1 page (`3`, `5`, or `7` days) |
| `Ctrl + Shift + H` | Jump back to Today (default anchor) |
| `Ctrl + Shift + ?` | Open Pro Tips modal (Shortcuts & Markdown reference) |
| `Ctrl + Shift + F` | Open Search visor *(avoid triggering while a non-standard header input is focused)* |
| `Ctrl + Shift + Z` | Undo last deleted task (`POST /todos`, restoring `text`, `current_date`/`list_id`, `position`, `highlight_color`, `highlight_identifier` under a new server `id`/`uuid`) |

### 10.2 Focus Navigation & Undo Observations
- `Tab` / `Shift+Tab` traverses focusable inputs (`input.todo__input`), checkboxes (`input.todo__checkbox`), and inline hover/details buttons across columns.
- `ArrowUp` / `ArrowDown` do **not** move focus across task rows (`li.todo__list-item` has `tabindex="-1"`).
- `Ctrl + Z` does **nothing** for task deletion undo (only `Ctrl + Shift + Z` is bound to undo deletion).
- **Recently Deleted Popover (Footer Trash Icon):**
  - Session-scoped stack (*"Saved until you close your browser or log out"*).
  - Table lists `(text, dateOrListName, Restore button)`; clicking `Restore` re-creates the todo via `POST /todos`.

---

## 11. Preferences, Color Palettes & Account Settings

### 11.1 Preferences Drawer (Bottom-Left Icon; closes via `Close` button, NOT `Escape`)
1. **Accent Color Picker (10 swatches):**
   - `#852CE6` (Purple)
   - `#ED0C00` (Red)
   - `#E10061` (TeuxDeux Pink — default)
   - `#FFCC00` (Yellow)
   - `#00CF58` (Green)
   - `#00D2A3` (Teal)
   - `#000000` (Black)
   - `#2357DC` (Blue)
   - `#65C7FF` (Sky Blue)
   - Custom Rainbow Picker (arbitrary hex)
2. **Columns:** `1` (Focus) | `3` | `5` | `7`
3. **Text Size:** `S` | `M` | `L` (`fz--small` / `fz--medium` / `fz--large`)
4. **Spacing:** `S` | `M` | `L` (`space--small` / `space--medium` / `space--large`)
5. **Completed To-dos:** `Show Completed To-dos` | `Hide Completed To-dos`
6. **Bullet Style:** 4 options (`None`, `Dot`, `Square`, `Arrow/Dash`)
7. **Start on:** `Today` | `Yesterday`
8. **Lines:** `Show Lines Between To-dos` | `Hide Lines Between To-dos` (`hide-lines--false` / `hide-lines--true`)
9. **Display Mode:** `Light` | `Dark`
10. **Celebrations:** `Off` | `On`

*(Note: Toggling display preferences like `Lines`, `Text Size`, `Start on` updates `<html>` / client store immediately with zero blocking REST calls during interaction; workspace-persisted preferences like Accent Color also live in `/settings/colors`.)*

### 11.2 Account Settings Routes (`/settings/*`)
- **`/settings/account`:** Display Name, Email Address, New Password / Confirm New Password, Timezone (`<select>` with 420 IANA zones), `Save Changes`, `Delete my account`, **DATA** (`Request Backup` emailed export), **BETA PROGRAM** (`Join our beta program`).
- **`/settings/email` (Daily Digest):** Delivery Time (`never`, `12am`–`11pm`), read-only inbound email-to-todo address (`todo+<token>@email.teuxdeux.com`), `Save`.
- **`/settings/subscription/plan`:** Plan & billing management.
- **`/settings/colors`:** Same 10-swatch palette + `Save Changes`.

---

## 12. Observed API Surface & Canonical Data Schemas

### 12.1 Observed REST Endpoints (`/api/v4/workspaces/{workspaceId}/...`)
| Domain | Method & Path | Purpose |
|---|---|---|
| **Bootstrap** | `GET /home` | SSR/hydrated initial workspace, todos (post-rollover), list sets, lists, recurring rules |
| **Todos** | `GET /todos?since=YYYY-MM-DD&until=YYYY-MM-DD` | Fetch (and lazily materialize recurring) todos for date window |
| **Todos** | `GET /todos/{todoId}` | Fetch single todo with full `details` & `recurring_todo` |
| **Todos** | `POST /todos` | Create inline todo (or NLP `recurring_todo`) |
| **Todos** | `PATCH /todos/{todoId}` | Update todo text (detaches if recurring) |
| **Todos** | `DELETE /todos/{todoId}` | Delete todo (`204 No Content`) |
| **Todos** | `POST /todos/{todoId}/state` | Toggle `done` completion state |
| **Todos** | `POST /todos/{todoId}/reposition` | Reorder within column or move across dates / Someday lists |
| **Todos** | `POST /todos/{todoId}/highlight` | Set or clear highlight color & identifier |
| **Details** | `POST /todos/{todoId}/details` | Upsert Lexical rich-text notes JSON |
| **Recurring** | `POST /recurring` | Create recurring rule (`201`) |
| **Recurring** | `PATCH /recurring/{recurringId}` | Update recurring rule & attached future instances |
| **Recurring** | `DELETE /recurring/{recurringId}` | Delete rule & uncompleted instances (`204`) |
| **Lists** | `POST /list-sets/{listSetId}/lists?expand=position,id` | Create Someday list (`201`) |
| **Lists** | `PATCH /list-sets/{listSetId}/lists/{listId}` | Rename / update Someday list |
| **Lists** | `DELETE /list-sets/{listSetId}/lists/{listId}` | Delete Someday list and contained todos (`204`) |
| **Day Labels** | `GET /day-labels`, `/day-labels/for-date-range`, `/day-labels/locales/2026`, `/day-labels/subscriptions` | Holiday calendars & custom day labels |
| **Search** | `GET /search/?q={query}` | Cross-entity search (`todos`, `todo_details`, `recurring_todos`, `lists`, `list_sets`) |
| **Focus** | `GET /settings/focus-modes` | Fetch 10 focus-mode backgrounds/themes |
| **Notifications** | `GET /api/v4/account/notifications`, `GET /notifications` | Fetch account/system notifications |

### 12.2 Canonical TypeScript Schemas (Observed Fields)
```ts
export interface Todo {
  id: number;
  uuid: string;
  cid: string | null;
  workspace_id: number;
  text: string;
  current_date: string | null; // "YYYY-MM-DD" for daily; null for Someday list items
  list_id: number | null;      // null for daily; Someday list ID otherwise
  list?: {
    id: number;
    name: string;
    list_set: { id: number; name: string };
  } | null;
  position: number;            // 0-based index within column/list
  done: boolean;
  has_details: boolean;
  details?: TodoDetails | null;
  highlight_color: string | null;      // e.g. "e5f1ff" | "ffdbdc" | "dbf5ea" | "fff2cc"
  highlight_identifier: 'blue' | 'red' | 'green' | 'yellow' | null;
  recurring_todo_id: number | null;
  recurring_todo?: RecurringTodo | null;
  total_days_swept: number;
  created_at: string;          // ISO-8601
  updated_at: string;
  text_updated_at: string | null;
  done_updated_at: string | null;
  position_updated_at: string | null;
  column_updated_at: string | null;
}

export interface TodoDetails {
  id: number;
  contents: {
    root: {
      type: 'root';
      children: unknown[];     // Lexical serialized node tree (paragraphs, checklists, links, images)
      direction: 'ltr' | 'rtl' | null;
      format: string;
      indent: number;
      version: number;
    };
  };
  imported_details: unknown | null;
  history: unknown[];
  created_at: string;
  todo?: Todo;
}

export interface RecurringTodo {
  id: number;
  uuid: string;
  workspace_id: number;
  text: string;
  recurrence_rule: string;     // iCal format: "DTSTART:...\nRRULE:FREQ=...;INTERVAL=...;UNTIL=..."
  start_date: string;          // "YYYY-MM-DD"
  position: number;
  highlight_color: string | null;
  highlight_identifier: 'blue' | 'red' | 'green' | 'yellow' | null;
  created_at: string;
  updated_at: string;
  todos?: Todo[];
}

export interface SomedayList {
  id: number;
  uuid: string;
  list_set_id: number;
  list_set: {
    id: number;
    workspace_id: number;
    name: string;
    position: number;
    created_at: string;
    updated_at: string;
  };
  name: string;
  position: number;
  shared_metadata: Record<string, unknown> | null;
  todos?: Todo[];
  created_at: string;
  updated_at: string;
}
```

---

## 13. Target Clone Architecture: Next.js + Supabase + Material 3 Expressive

> **Superseded by `TODO.md`.** Known problem **[added]**: `current_date` is a reserved PostgreSQL keyword. Unquoted in a query or constraint it means *today*, not the column, so the check constraint, index and sweep below would be wrong or fail. Name the column `scheduled_on`.

### 13.1 Database Schema (Supabase PostgreSQL + RLS)
Every user-owned table scopes access via `workspace_id` / `user_id = auth.uid()` with Row-Level Security enabled:
1. **`profiles` / `user_preferences`**:
   - `id uuid PK references auth.users`, `display_name`, `email`, `timezone text default 'UTC'`, `accent_color text default '#E10061'`, `display_mode text default 'light'`, `column_partition int default 5`, `text_size text default 'medium'`, `spacing text default 'medium'`, `show_completed boolean default true`, `bullet_style text default 'none'`, `start_on text default 'today'`, `show_lines boolean default true`, `celebrations boolean default true`, `someday_collapsed boolean default false`, `daily_digest_hour int`.
2. **`workspaces`**: `id uuid PK`, `owner_id uuid`, `name text`, timestamps.
3. **`list_sets`**: `id uuid PK`, `workspace_id uuid FK`, `name text`, `position int`, timestamps.
4. **`someday_lists`**: `id uuid PK`, `list_set_id uuid FK on delete cascade`, `workspace_id uuid FK`, `name text`, `position int`, timestamps.
5. **`recurring_todos`**: `id uuid PK`, `workspace_id uuid FK`, `text text`, `recurrence_rule text`, `start_date date`, `materialized_until date`, `position int`, `highlight_identifier text`, timestamps.
6. **`todos`**: `id uuid PK`, `workspace_id uuid FK`, `text text`, `current_date date`, `list_id uuid FK on delete cascade`, `position int`, `done boolean default false`, `has_details boolean default false`, `details_json jsonb`, `highlight_identifier text`, `recurring_todo_id uuid FK on delete set null`, `total_days_swept int default 0`, `last_swept_date date`, timestamps.
   - **Check constraint:** `(current_date IS NOT NULL AND list_id IS NULL) OR (current_date IS NULL AND list_id IS NOT NULL)` (mutual exclusivity between Daily column and Someday list).
   - **Indexes:** `(workspace_id, current_date, position)`, `(workspace_id, list_id, position)`, GIN/trigram index on `text` for fast `/search`.
7. **`day_label_subscriptions`** & **`custom_day_labels`**: Holiday calendar country codes + user custom emoji/date holidays.

### 13.2 Critical Server Functions / RPCs (Supabase SQL + Next.js App Router)
1. **`sweep_overdue_todos(p_workspace_id uuid, p_user_today date)`**:
   - Atomically finds all rows where `workspace_id = p_workspace_id AND current_date < p_user_today AND done = false`.
   - Computes `days_elapsed = p_user_today - current_date`, updates `current_date = p_user_today`, increments `total_days_swept += days_elapsed`, and assigns contiguous `position` indices immediately **after** Today's existing uncompleted tasks and **before** Today's completed (`done = true`) tasks.
   - Executed idempotently on SSR/bootstrap load of `/home` (using the user's `timezone` to compute `p_user_today`).
2. **`materialize_recurring_todos(p_workspace_id uuid, p_until date)`**:
   - Uses `rrule` to generate missing `todos` instances for active `recurring_todos` up to `p_until`, respecting `DTSTART`, `INTERVAL`, `BYDAY`, `BYMONTHDAY`/`BYSETPOS`, and advancing `materialized_until` to avoid duplicate creation (including across detached/deleted dates via a `recurring_todo_exceptions (recurring_todo_id, occurrence_date)` table so deleted/moved single occurrences don't regenerate).
3. **`reposition_todo(...)` & `toggle_todo_state(...)`**:
   - Server-enforced atomic transactions ensuring 0-based gapless `position` ordering and enforcing the **incomplete-above-completed** invariant on both drop and completion toggle.

### 13.3 Material 3 Expressive Design Mapping
While keeping TeuxDeux's unmistakable high-density horizontal rhythm, ruled paper metaphor, and snappy inline editing, the UI layer will apply **Material 3 Expressive** principles:
- **Dynamic Color Tokens (`--md-sys-color-*`):** Derive M3 tonal palettes (`primary`, `primary-container`, `surface-container-low/high`, `outline-variant`) directly from the user's selected TeuxDeux accent color (9 presets + custom color picker) across Light and Dark themes.
- **Expressive Shape & Motion:**
  - Pill/squircle segmented controls (`1 | 3 | 5 | 7`, `<< < > >>`, Calendar), rounded expressive cards (`--md-sys-shape-corner-large`) for Focus Mode and modals/drawers, spring-physics transitions (`cubic-bezier(0.2, 0, 0, 1)` / Framer Motion) on column shifts, drag placeholders, and Someday collapse/expand.
  - M3 tactile state layers (`hover`, `focus-visible`, `pressed`) on task checkboxes, hover action icon buttons, and floating formatting toolbar chips.
- **Typography & Density Controls:** Map TeuxDeux's `Text Size (S/M/L)`, `Spacing (S/M/L)`, `Lines (Show/Hide)`, and `Bullet Style` onto M3 expressive type scale tokens while preserving single-line scanability in columns.
