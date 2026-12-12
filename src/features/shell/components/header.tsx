'use client'

import {
  ChevronDown,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Heading,
  ListTodo,
  Moon,
  Plus,
  Search,
  Sun,
  Tomorrow,
} from '@/components/icons'
import { useState } from 'react'
import Menu from '@/components/shared/menu'
import { addDays, parts, WEEKDAY_NAMES, weekdayOf, type Day } from '@/domain/dates/dates'
import ButtonGroup from '@/components/shared/button-group'
import { useTheme } from '@/features/settings/hooks/useTheme'
import { cn } from '@/lib/cn'
import { useUI, type DaysShown } from '../store'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT = MONTHS.map((m) => m.slice(0, 3))

const label = (day: Day) => `${parts(day).date} ${SHORT[parts(day).month - 1]}`

type Props = {
  days: Day[]
  today: Day
  maxDays: DaysShown
  onNewTask: () => void
}

const Header = ({ days, today, maxDays, onNewTask }: Props) => {
  const [menu, setMenu] = useState(false)
  const { resolved, setTheme } = useTheme()
  const daysShown = useUI((s) => s.daysShown)
  const start = useUI((s) => s.start) ?? today
  const set = useUI((s) => s.set)
  const first = days[0]
  const away = !days.includes(today)
  const go = (delta: number) => set({ start: addDays(start, delta) === today ? null : addDays(start, delta) })

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-4">
      <div className="mr-auto">
        <h1 className="font-display text-[34px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap">
          {MONTHS[parts(first).month - 1]} <span className="font-medium text-primary">{parts(first).year}</span>
        </h1>
        <p className="mt-1.5 text-[13px] font-semibold text-text-muted">
          {days.length > 1 ? `${label(first)} – ${label(days.at(-1)!)}` : `${WEEKDAY_NAMES[weekdayOf(first)]} ${label(first)}`}
        </p>
      </div>

      {away && (
        <button
          type="button"
          onClick={() => set({ start: null })}
          className="h-11 animate-pop rounded-[22px] bg-primary-container px-5 text-[14px] font-bold text-on-primary-container transition-[border-radius,transform] duration-250 ease-spring active:scale-[0.97] active:rounded-xl active:duration-350"
          title="Today (T)"
        >
          Today
        </button>
      )}

      <ButtonGroup
        items={[
          { key: 'pp', label: <ChevronFirst className="size-5" />, title: `Back ${daysShown} days`, onClick: () => go(-daysShown) },
          { key: 'p', label: <ChevronLeft className="size-5" />, title: 'Previous day', onClick: () => go(-1) },
          { key: 'n', label: <ChevronRight className="size-5" />, title: 'Next day', onClick: () => go(1) },
          { key: 'nn', label: <ChevronLast className="size-5" />, title: `Forward ${daysShown} days`, onClick: () => go(daysShown) },
        ]}
      />

      <ButtonGroup
        items={([1, 3, 5] as const)
          .filter((n) => n <= maxDays)
          .map((n) => ({
            key: String(n),
            label: <span className="font-display text-[15px]">{n}</span>,
            title: `Show ${n} day${n > 1 ? 's' : ''} (${n})`,
            active: daysShown === n,
            onClick: () => set({ daysShown: n }),
          }))}
      />

      <Menu
        open={menu}
        onClose={() => setMenu(false)}
        align="end"
        items={[
          {
            label: 'Task for tomorrow',
            icon: <Tomorrow className="size-5" />,
            onSelect: () => document.getElementById(`add-${addDays(today, 1)}`)?.focus(),
          },
          {
            label: 'Section heading',
            icon: <Heading className="size-5" />,
            onSelect: () => set({ prefill: { target: `add-${days.includes(today) ? today : days[0]}`, text: '# ' } }),
          },
          { label: 'New list', icon: <ListTodo className="size-5" />, onSelect: () => set({ newListRequested: true }) },
        ]}
      >
        <div className="flex gap-0.5">
          <button
            type="button"
            onClick={onNewTask}
            className="flex h-11 items-center gap-2 rounded-l-[22px] rounded-r-[6px] bg-primary pr-4.5 pl-4 text-[14px] font-bold text-on-primary transition-[border-radius,filter] duration-250 ease-spring hover:brightness-110 active:rounded-xl active:duration-350"
            title="New task (N)"
          >
            <Plus className="size-5" /> New task
          </button>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-haspopup="menu"
            aria-expanded={menu}
            className={cn(
              'grid h-11 w-11 place-items-center bg-primary text-on-primary transition-[border-radius,filter] duration-250 ease-spring hover:brightness-110 active:rounded-xl active:duration-350',
              menu ? 'rounded-[22px]' : 'rounded-l-[6px] rounded-r-[22px]',
            )}
            aria-label="More ways to add"
          >
            <ChevronDown className={cn('size-5 transition-transform duration-250 ease-spring', menu && 'rotate-180')} />
          </button>
        </div>
      </Menu>

      <button
        type="button"
        onClick={() => set({ commandOpen: true, commandMode: 'run' })}
        className="flex h-11 items-center gap-3 rounded-[22px] bg-surface-high pr-3 pl-4 text-text transition-[border-radius,transform,background-color] duration-250 ease-spring hover:bg-surface-highest active:scale-[0.97] active:rounded-xl active:duration-350"
        aria-label="Command menu (Ctrl K)"
      >
        <Search className="size-5" />
        <kbd className="rounded-md bg-surface-highest px-1.5 py-0.5 font-sans text-[11px] font-bold">Ctrl K</kbd>
      </button>

      <div className="flex gap-0.5" role="group" aria-label="Theme">
        {(['light', 'dark'] as const).map((t, i) => (
          <button
            key={t}
            type="button"
            aria-label={t === 'light' ? 'Light theme' : 'Dark theme'}
            aria-pressed={resolved === t}
            onClick={() => setTheme(t)}
            className={cn(
              'grid size-11 place-items-center transition-[border-radius,background-color] duration-250 ease-spring active:rounded-[14px]! active:duration-350',
              i === 0 ? 'rounded-l-[22px] rounded-r-[6px]' : 'rounded-l-[6px] rounded-r-[22px]',
              resolved === t ? 'rounded-[22px]! bg-primary text-on-primary' : 'bg-surface-high hover:bg-surface-highest',
            )}
          >
            {t === 'light' ? <Sun className="size-5" fill={resolved === t} /> : <Moon className="size-5" fill={resolved === t} />}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => set({ helpOpen: true })}
        className="grid size-11 place-items-center rounded-[22px] bg-surface-high transition-[border-radius,background-color] duration-250 ease-spring hover:bg-surface-highest active:rounded-xl active:duration-350"
        aria-label="Keyboard shortcuts (?)"
      >
        <CircleHelp className="size-5.5" />
      </button>
    </header>
  )
}

export default Header
