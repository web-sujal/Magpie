'use client'

import { ArrowRight, CalendarDays, CornerDownLeft, Search } from '@/components/icons'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { addDays, parts, weekdayOf } from '@/domain/dates/dates'
import Dialog from '@/components/shared/dialog'
import { useTheme } from '@/features/settings/hooks/useTheme'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import { useSomedaySize } from '@/features/someday/hooks/useSomedaySize'
import { useSearch } from '../hooks/useSearch'

type Entry = { id: string; icon: ReactNode; label: string; hint?: string; run: () => void | Promise<unknown> }

const DAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' }

/** Blurred backdrop. Runs commands, finds tasks, adds what was typed to today, or moves the selected task. */
const CommandMenu = () => {
  const open = useUI((s) => s.commandOpen)
  const set = useUI((s) => s.set)
  const close = () => set({ commandOpen: false })
  return open ? <Menu close={close} /> : null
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
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const results = useSearch(query)
  const q = query.trim().toLowerCase()
  const moving = mode === 'move' && selection

  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i))
  const dayLabel = (d: string, i: number) => (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${DAY_NAMES[weekdayOf(d)]} ${parts(d).date}`)

  const entries: Entry[] = moving
    ? [
        ...days.map((d, i): Entry => ({
          id: `day-${d}`,
          icon: <CalendarDays className="size-4.5" />,
          label: dayLabel(d, i),
          run: async () => {
            await actions.toDay(selection.ref, d)
            set({ selection: { ...selection, place: { day: d } } })
          },
        })),
        ...(results?.destinations ?? []).map((l): Entry => ({
          id: `list-${l.id}`,
          icon: <ArrowRight className="size-4.5" />,
          label: l.name,
          hint: l.tab,
          run: () => actions.move(selection.ref, { listId: l.id }, 0),
        })),
      ].filter((e) => !q || e.label.toLowerCase().includes(q))
    : [
        ...(q
          ? [
              {
                id: 'add',
                icon: <CornerDownLeft className="size-4.5" />,
                label: `Add “${query.trim()}” to today`,
                run: () => actions.add({ day: today }, query),
              },
            ]
          : []),
        ...(results?.found ?? []).map((t): Entry => ({
          id: `task-${t.id}`,
          icon: <Search className="size-4.5" />,
          label: t.text,
          hint: t.where,
          run: () => {
            if (t.scheduled_on)
              set({
                start: t.scheduled_on === today ? null : t.scheduled_on,
                selection: { key: t.id, ref: t.id, place: { day: t.scheduled_on } },
              })
            else if (t.list_id) setSomedaySize('half', { selection: { key: t.id, ref: t.id, place: { listId: t.list_id } } })
            router.push('/')
          },
        })),
        ...(
          [
            { id: 'go-days', label: 'Go to Days', hint: 'G D', run: () => router.push('/') },
            { id: 'go-someday', label: 'Go to Someday', hint: 'G S', run: () => router.push('/someday') },
            { id: 'go-settings', label: 'Settings', hint: 'G ,', run: () => router.push('/settings') },
            { id: 'today', label: 'Jump to today', hint: 'T', run: () => set({ start: null }) },
            { id: 'd1', label: 'Show 1 day', hint: '1', run: () => set({ daysShown: 1 }) },
            { id: 'd3', label: 'Show 3 days', hint: '3', run: () => set({ daysShown: 3 }) },
            { id: 'd5', label: 'Show 5 days', hint: '5', run: () => set({ daysShown: 5 }) },
            {
              id: 'theme',
              label: resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
              run: () => setTheme(resolved === 'dark' ? 'light' : 'dark'),
            },
            { id: 'undo', label: 'Undo', hint: 'Ctrl Z', run: () => actions.undo() },
            { id: 'help', label: 'Keyboard shortcuts', hint: '?', run: () => set({ helpOpen: true }) },
          ] as Omit<Entry, 'icon'>[]
        )
          .filter((c) => !q || c.label.toLowerCase().includes(q))
          .map((c) => ({ ...c, icon: <ArrowRight className="size-4.5" /> })),
      ]

  const index = Math.min(active, Math.max(0, entries.length - 1))
  const run = async (entry: Entry | undefined) => {
    if (!entry) return
    close()
    await entry.run()
  }

  return (
    <Dialog open onClose={close} label={moving ? 'Move to' : 'Command menu'} position="top" className="max-w-xl overflow-hidden">
      <div className="flex items-center gap-3 border-b border-outline-faint px-5">
        <Search className="size-5 text-text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(a + 1, entries.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(a - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              void run(entries[index])
            }
          }}
          placeholder={moving ? 'Move to… a day or a list' : 'Type a command, find a task, or add one'}
          aria-label="Command"
          className="h-15 flex-1 bg-transparent text-[16px] font-medium outline-none placeholder:text-text-muted"
        />
      </div>
      <ul role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {entries.map((entry, i) => (
          <li key={entry.id} role="option" aria-selected={i === index}>
            <button
              type="button"
              onMouseEnter={() => setActive(i)}
              onClick={() => void run(entry)}
              className={cn(
                'flex w-full items-center gap-3 rounded-row px-3 py-2.5 text-left text-[14px] font-medium',
                i === index && 'bg-secondary-container text-on-secondary-container',
              )}
            >
              <span className="text-current/70">{entry.icon}</span>
              <span className="min-w-0 flex-1 truncate">{entry.label}</span>
              {entry.hint && <span className="shrink-0 text-[12px] font-semibold text-current/60">{entry.hint}</span>}
            </button>
          </li>
        ))}
        {entries.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-text-muted">Nothing matches.</li>}
      </ul>
    </Dialog>
  )
}

export default CommandMenu
