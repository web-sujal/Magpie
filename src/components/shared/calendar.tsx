'use client'

import { ChevronLeft, ChevronRight } from '@/components/icons'
import { useEffect, useRef, useState } from 'react'
import { addDays, addMonths, dayName, daysFrom, parts, startOfWeek, type Day } from '@/domain/dates/dates'
import { cn } from '@/lib/cn'
import { haptic } from '@/lib/feedback'
import { glide } from '@/lib/motion'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MOVES: Record<string, (d: Day) => Day> = {
  ArrowLeft: (d) => addDays(d, -1),
  ArrowRight: (d) => addDays(d, 1),
  ArrowUp: (d) => addDays(d, -7),
  ArrowDown: (d) => addDays(d, 7),
  PageUp: (d) => addMonths(d, -1),
  PageDown: (d) => addMonths(d, 1),
}

type Props = { value: Day; today: Day; onPick: (day: Day) => void; /** Days before this cannot be picked. */ min?: Day }

/** One month, Monday first. Arrows move by day and week, Page Up and Down by month. */
const Calendar = ({ value, today, onPick, min }: Props) => {
  const [at, setAt] = useState(value)
  const grid = useRef<HTMLDivElement>(null)
  const byKey = useRef(false)
  const finger = useRef<{ x: number; y: number } | null>(null)
  const { year, month } = parts(at)
  const first = `${at.slice(0, 8)}01`
  const days = daysFrom(startOfWeek(first), 42)
  const closed = (d: Day) => min !== undefined && d < min

  useEffect(() => {
    if (byKey.current) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
    byKey.current = false
  }, [at])

  const turn = (by: 1 | -1) => {
    setAt(addMonths(first, by))
    // By finger the new month comes from the side it was pulled from.
    if (matchMedia('(hover: none)').matches) glide(grid.current, { x: by * 32, opacity: 0.3 })
  }

  const arrow =
    'grid size-11 place-items-center rounded-full bg-surface-high transition-morph hover:bg-surface-highest active:rounded-[14px] phone:size-12'
  return (
    <div>
      <div className="flex items-center gap-1.5 pb-3">
        <h2 aria-live="polite" className="flex-1 pl-2 font-display text-[22px] font-extrabold tracking-tight">
          {MONTHS[month - 1]} <span className="font-medium text-primary">{year}</span>
        </h2>
        <button type="button" aria-label="Previous month" onClick={() => turn(-1)} className={arrow}>
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" aria-label="Next month" onClick={() => turn(1)} className={arrow}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-[12px] font-bold text-text-muted">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div
        ref={grid}
        className="grid grid-cols-7 justify-items-center gap-y-0.5"
        onTouchStart={(e) => (finger.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          if (!finger.current) return
          const dx = e.changedTouches[0].clientX - finger.current.x
          const dy = e.changedTouches[0].clientY - finger.current.y
          finger.current = null
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return
          haptic('nav')
          turn(dx < 0 ? 1 : -1)
        }}
        onKeyDown={(e) => {
          const move = MOVES[e.key]
          if (!move) return
          e.preventDefault()
          e.stopPropagation()
          byKey.current = true
          setAt(move(at))
        }}
      >
        {days.map((d) => (
          <button
            key={d}
            type="button"
            data-pick
            disabled={closed(d)}
            tabIndex={d === at ? 0 : -1}
            data-autofocus={d === at || undefined}
            aria-label={`${dayName(d, today)}${d === value ? ', shown now' : ''}`}
            aria-current={d === today ? 'date' : undefined}
            onClick={() => onPick(d)}
            className={cn(
              'grid size-11 place-items-center rounded-[22px] font-display text-[16px] font-bold transition-morph active:rounded-[14px] disabled:opacity-30',
              d.slice(0, 7) !== at.slice(0, 7) && 'text-text-muted opacity-60',
              d === today
                ? 'bg-primary text-on-primary'
                : d === value
                  ? 'bg-primary-container text-on-primary-container'
                  : 'enabled:hover:bg-surface-highest',
            )}
          >
            {parts(d).date}
          </button>
        ))}
      </div>
    </div>
  )
}

export default Calendar
