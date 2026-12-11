'use client'

import { ChevronDown, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, CircleHelp, Moon, Plus, Search, Sun } from 'lucide-react'
import { addDays, parts, type Day } from '@/domain/dates/dates'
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
        <h1 className="font-display text-[34px] leading-none font-extrabold tracking-tight">
          {MONTHS[parts(first).month - 1]} <span className="text-primary">{parts(first).year}</span>
        </h1>
        <p className="mt-1.5 text-[13px] font-semibold text-text-muted">
          {days.length > 1 ? `${label(first)} – ${label(days.at(-1)!)}` : label(first)}
        </p>
      </div>

      {away && (
        <button
          type="button"
          onClick={() => set({ start: null })}
          className="h-11 rounded-full bg-primary-container px-4 text-[13px] font-bold text-on-primary-container"
          title="Today (T)"
        >
          Today
        </button>
      )}

      <ButtonGroup
        items={[
          { key: 'pp', label: <ChevronFirst className="size-4.5" />, title: `Back ${daysShown} days`, onClick: () => go(-daysShown) },
          { key: 'p', label: <ChevronLeft className="size-4.5" />, title: 'Previous day', onClick: () => go(-1) },
          { key: 'n', label: <ChevronRight className="size-4.5" />, title: 'Next day', onClick: () => go(1) },
          { key: 'nn', label: <ChevronLast className="size-4.5" />, title: `Forward ${daysShown} days`, onClick: () => go(daysShown) },
        ]}
      />

      <ButtonGroup
        items={([1, 3, 5] as const)
          .filter((n) => n <= maxDays)
          .map((n) => ({
            key: String(n),
            label: n,
            title: `Show ${n} day${n > 1 ? 's' : ''} (${n})`,
            active: daysShown === n,
            onClick: () => set({ daysShown: n }),
          }))}
      />

      <div className="flex gap-0.5">
        <button
          type="button"
          onClick={onNewTask}
          className="flex h-11 items-center gap-2 rounded-l-full rounded-r-md bg-primary pr-4 pl-4.5 text-[14px] font-bold text-on-primary hover:brightness-110"
          title="New task (N)"
        >
          <Plus className="size-4.5" strokeWidth={2.75} /> New task
        </button>
        <button
          type="button"
          onClick={() => set({ commandOpen: true, commandMode: 'run' })}
          className="grid h-11 w-11 place-items-center rounded-l-md rounded-r-full bg-primary text-on-primary hover:brightness-110"
          aria-label="More ways to add"
        >
          <ChevronDown className="size-4.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => set({ commandOpen: true, commandMode: 'run' })}
        className="flex h-11 items-center gap-3 rounded-full bg-surface-high pr-3 pl-4 text-text-muted hover:bg-surface-highest"
        aria-label="Command menu (Ctrl K)"
      >
        <Search className="size-4.5" />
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
              'grid size-11 place-items-center transition-[border-radius,background-color] duration-400 ease-spring',
              i === 0 ? 'rounded-l-full rounded-r-md' : 'rounded-l-md rounded-r-full',
              resolved === t ? 'rounded-full! bg-primary text-on-primary' : 'bg-surface-high hover:bg-surface-highest',
            )}
          >
            {t === 'light' ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => set({ helpOpen: true })}
        className="grid size-11 place-items-center rounded-full bg-surface-high hover:bg-surface-highest"
        aria-label="Keyboard shortcuts (?)"
      >
        <CircleHelp className="size-5" />
      </button>
    </header>
  )
}

export default Header
