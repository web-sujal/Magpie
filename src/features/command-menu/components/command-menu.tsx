'use client'

import {
  Archive,
  CalendarDays,
  CalendarToday,
  Check,
  CheckCircle,
  CornerDownLeft,
  Keyboard,
  Moon,
  Search,
  ListTodo,
  Settings,
  Star,
  Sun,
  Undo,
} from '@/components/icons'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { addDays, dayName, maxDay, parts, WEEKDAY_NAMES, weekdayOf } from '@/domain/dates/dates'
import { parseDay } from '@/domain/dates/parse'
import type { Found } from '@/domain/tasks/search'
import { LIMITS } from '@/domain/tasks/types'
import type { Place } from '@/data/commands/queries'
import Calendar from '@/components/shared/calendar'
import Dialog from '@/components/shared/dialog'
import { useTheme } from '@/features/settings/hooks/useTheme'
import MoveSheet from '@/features/phone/components/move-sheet'
import SearchView from '@/features/phone/components/search-view'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import TypedInput from '@/features/tasks/components/typed-input'
import { useMoveTo } from '@/features/tasks/hooks/useMoveTo'
import { useTyped } from '@/features/tasks/hooks/useTyped'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import { useSomedaySize } from '@/features/someday/hooks/useSomedaySize'
import { useSearch } from '../hooks/useSearch'

type Entry = {
  id: string
  icon: ReactNode
  label: string
  hint?: string
  /** A second line: where a search matched when it was not the name. */
  note?: string | null
  done?: boolean
  /** Runs without closing the menu. */
  stays?: boolean
  run: () => void | Promise<unknown>
}

/** Blurred backdrop. Finds tasks, runs commands, adds what was typed, or moves the selected task. The phone has a search page and a sheet instead. */
const CommandMenu = () => {
  const open = useUI((s) => s.commandOpen)
  const moving = useUI((s) => (s.commandMode === 'move' ? s.selection : null))
  const set = useUI((s) => s.set)
  const phone = usePhone()
  const close = () => set({ commandOpen: false })
  if (!open) return null
  if (!phone) return <Menu close={close} />
  return moving ? <MoveSheet selection={moving} onClose={close} /> : <SearchView onClose={close} />
}

const Menu = ({ close }: { close: () => void }) => {
  const router = useRouter()
  const today = useToday()
  const actions = useTaskActions()
  const { resolved, setTheme } = useTheme()
  const mode = useUI((s) => s.commandMode)
  const selection = useUI((s) => s.selection)
  const set = useUI((s) => s.set)
  const [, setSomedaySize] = useSomedaySize()
  const moveTo = useMoveTo()
  const typed = useTyped(today)
  const query = typed.value
  // null until an arrow or the mouse picks one: Enter then takes the best match.
  const [picked, setPicked] = useState<number | null>(null)
  const [calendar, setCalendar] = useState(false)
  const results = useSearch(query)
  const q = query.trim().toLowerCase()
  const moving = mode === 'move' && selection

  const typedDay = q ? parseDay(q, today) : null

  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i))
  const dayLabel = (d: string, i: number) => (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${WEEKDAY_NAMES[weekdayOf(d)]} ${parts(d).date}`)

  const pickDay = (day: string): Entry => ({
    id: `day-${day}`,
    icon: <CalendarDays className="size-4.5" />,
    label: dayName(day, today),
    run: () => moveTo({ day }),
  })

  const openTask = (t: Found) => {
    const place: Place = t.scheduled_on ? { day: t.scheduled_on } : { listId: t.list_id! }
    const selection = { key: t.id, ref: t.id, place }
    if ('day' in place) {
      set({ start: place.day === today ? null : place.day, selection })
      router.push('/')
    } else {
      const tab = results?.destinations.find((l) => l.id === place.listId)?.tabId
      setSomedaySize('half', { selection, ...(tab ? { lastTab: tab } : {}) })
    }
  }
  const whereIs = (t: Found) =>
    t.scheduled_on ? dayName(t.scheduled_on, today) : (results?.destinations.find((l) => l.id === t.list_id)?.name ?? 'Someday')

  const add: Entry = {
    id: 'add',
    icon: <CornerDownLeft className="size-4.5" />,
    label: `Add “${typed.parsed?.text ?? ''}” to ${dayName(typed.parsed?.day ?? today, today).replace(/^To/, 'to')}`,
    hint: typed.parsed?.repeat ? 'Repeats' : undefined,
    run: () => actions.add({ day: today }, query, typed.dismissed),
  }

  const entries: Entry[] = moving
    ? [
        ...(typedDay && !days.includes(typedDay) ? [pickDay(typedDay)] : []),
        ...days
          .map((d, i) => ({ ...pickDay(d), label: dayLabel(d, i) }))
          .filter((e) => !q || e.label.toLowerCase().includes(q) || e.id === `day-${typedDay}`),
        ...[
          {
            id: 'calendar',
            icon: <CalendarToday className="size-4.5" />,
            label: 'Pick a date…',
            stays: true,
            run: () => setCalendar(true),
          },
          ...(results?.destinations ?? []).map((l): Entry => ({
            id: `list-${l.id}`,
            icon: <ListTodo className="size-4.5" />,
            label: l.name,
            hint: l.tab,
            run: () => moveTo({ listId: l.id }, l.name),
          })),
        ].filter((e) => !q || e.label.toLowerCase().includes(q)),
      ]
    : [
        ...(q ? [add] : []),
        ...(typedDay
          ? [
              {
                id: 'go-date',
                icon: <CalendarDays className="size-4.5" />,
                label: `Go to ${dayName(typedDay, today).replace(/^To/, 'to')}`,
                run: () => {
                  set({ start: typedDay === today ? null : typedDay, selection: null })
                  router.push('/')
                },
              },
            ]
          : []),
        ...(results?.found ?? []).map((t): Entry => ({
          id: `task-${t.id}`,
          icon: t.done ? <Check className="size-4.5" /> : <Search className="size-4.5" />,
          label: t.text,
          note: t.snippet,
          done: t.done,
          hint: whereIs(t),
          run: () => openTask(t),
        })),
        ...(
          [
            { id: 'go-days', Icon: CalendarDays, label: 'Go to Days', hint: 'G D', run: () => router.push('/') },
            { id: 'go-someday', Icon: Archive, label: 'Go to Someday', hint: 'G S', run: () => router.push('/someday') },
            { id: 'go-check-in', Icon: CheckCircle, label: 'Go to Check-in', hint: 'G I', run: () => router.push('/check-in') },
            { id: 'go-settings', Icon: Settings, label: 'Settings', hint: 'G ,', run: () => router.push('/settings') },
            { id: 'today', Icon: Star, label: 'Jump to today', hint: 'T', run: () => set({ start: null }) },
            { id: 'date', Icon: CalendarToday, label: 'Jump to a date…', hint: 'G C', run: () => set({ calendarOpen: true }) },
            { id: 'd1', Icon: CalendarToday, label: 'Show 1 day', hint: '1', run: () => set({ daysShown: 1 }) },
            { id: 'd3', Icon: CalendarDays, label: 'Show 3 days', hint: '3', run: () => set({ daysShown: 3 }) },
            { id: 'd5', Icon: CalendarDays, label: 'Show 5 days', hint: '5', run: () => set({ daysShown: 5 }) },
            {
              id: 'theme',
              Icon: resolved === 'dark' ? Sun : Moon,
              label: resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
              run: () => setTheme(resolved === 'dark' ? 'light' : 'dark'),
            },
            { id: 'undo', Icon: Undo, label: 'Undo', hint: 'Ctrl Z', run: () => actions.undo() },
            { id: 'help', Icon: Keyboard, label: 'Keyboard shortcuts', hint: '?', run: () => set({ helpOpen: true }) },
          ] as (Omit<Entry, 'icon'> & { Icon: ComponentType<{ className?: string }> })[]
        )
          .filter((c) => !q || c.label.toLowerCase().includes(q))
          .map(({ Icon, ...c }) => ({ ...c, icon: <Icon className="size-4.5" /> })),
      ]

  // Adding is always on top, but when something matches, Enter opens the match. Ctrl+Enter still adds.
  const best = !moving && q && entries.length > 1 ? 1 : 0
  const index = Math.min(picked ?? best, Math.max(0, entries.length - 1))
  const run = async (entry: Entry | undefined) => {
    if (!entry) return
    if (!entry.stays) close()
    await entry.run()
  }

  const waiting = useRef(false)
  useEffect(() => {
    if (!results || !waiting.current) return
    waiting.current = false
    void run(entries[index])
  })

  if (moving && calendar)
    return (
      <Dialog open onClose={close} label="Move to" className="max-w-sm p-5">
        <Calendar
          value={maxDay('day' in selection.place ? selection.place.day : today, today)}
          today={today}
          min={today}
          onPick={(day) => {
            close()
            void moveTo({ day })
          }}
        />
      </Dialog>
    )

  return (
    <Dialog open onClose={close} label={moving ? 'Move to' : 'Command menu'} position="top" className="max-w-xl overflow-hidden">
      <div className="flex items-center gap-3 border-b border-outline-faint px-5">
        <Search className="size-5 text-text-muted" />
        <TypedInput
          typed={typed}
          onTyped={() => {
            waiting.current = false
            setPicked(null)
          }}
          autoFocus
          maxLength={LIMITS.taskText}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setPicked(Math.min(index + 1, entries.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setPicked(Math.max(index - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              if ((e.ctrlKey || e.metaKey) && !moving && q) void run(add)
              // Still reading the tasks: act once they are here, rather than add something that may exist.
              else if (!results) waiting.current = true
              else void run(entries[index])
            }
          }}
          placeholder={moving ? 'Move to… a day, a date or a list' : 'Find a task, type a command, or add one'}
          aria-label="Command"
          className="h-16 text-[19px] font-semibold"
        />
      </div>
      <ul role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {entries.map((entry, i) => (
          <li
            key={entry.id}
            role="option"
            aria-selected={i === index}
            ref={(el) => {
              // Follow the arrows, not the mouse.
              if (i === picked && el && !el.matches(':hover')) el.scrollIntoView({ block: 'nearest' })
            }}
          >
            <button
              type="button"
              onMouseMove={() => i !== index && setPicked(i)}
              onClick={() => void run(entry)}
              className={cn(
                'flex w-full items-center gap-3 rounded-row px-3 py-2.5 text-left text-[14px] font-medium',
                i === index && 'bg-primary-container text-on-primary-container',
              )}
            >
              <span className="text-current/70">{entry.icon}</span>
              <span className="min-w-0 flex-1">
                <span className={cn('block truncate', entry.done && 'line-through opacity-70')}>{entry.label}</span>
                {entry.note && <span className="block truncate text-[12.5px] text-current/65">{entry.note}</span>}
              </span>
              {entry.hint && <span className="shrink-0 text-[12px] font-semibold text-current/60">{entry.hint}</span>}
            </button>
          </li>
        ))}
        {entries.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-text-muted">Nothing matches.</li>}
      </ul>
      <footer className="flex gap-4 border-t border-outline-faint px-5 py-2.5 text-[12px] font-medium text-text-muted [@media(hover:none)]:hidden">
        {[
          ['↑ ↓', 'choose'],
          ['Enter', moving ? 'move' : 'open'],
          ...(q && !moving ? [['Ctrl Enter', 'add as a task']] : []),
          ['Esc', 'close'],
        ].map(([key, what]) => (
          <span key={key} className="flex items-center gap-1.5">
            <kbd className="rounded-md bg-surface-high px-1.5 py-0.5 font-sans text-[11px] font-bold text-text">{key}</kbd>
            {what}
          </span>
        ))}
      </footer>
    </Dialog>
  )
}

export default CommandMenu
