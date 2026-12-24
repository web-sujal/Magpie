'use client'

import { useLayoutEffect, useRef } from 'react'

import { daysFrom } from '@/domain/dates/dates'
import Header from '@/features/shell/components/header'
import { useDimmed } from '@/features/shell/hooks/useDimmed'
import { useNarrowDesktop } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI, type DaysShown } from '@/features/shell/store'
import { useDays } from '../hooks/useDays'
import DayColumn from './day-column'
import { glide } from '@/lib/motion'
import DayStrip from './day-strip'

/** Desktop days: header plus 1, 3 or 5 columns, today 1.35× as wide. */
const DaysBoard = ({ compact = false }: { compact?: boolean }) => {
  const today = useToday()
  const narrow = useNarrowDesktop()
  const dimmed = useDimmed()
  const maxDays: DaysShown = narrow ? 3 : 5
  const daysShown = Math.min(
    useUI((s) => s.daysShown),
    maxDays,
  ) as DaysShown
  const start = useUI((s) => s.start) ?? today
  const days = daysFrom(start, compact ? 7 : daysShown)
  // While a new 1/3/5 loads, the query still holds the old days; showing them in the new grid wraps them into a second row.
  const views = useDays(days, today)?.filter((v) => days.includes(v.day))

  // Later days or more of them come in from the right; earlier days or fewer of them from the left.
  // The board glides as one piece and keeps its columns, so half-typed text and scroll positions survive.
  const grid = useRef<HTMLDivElement>(null)
  const shown = useRef({ start, daysShown })
  useLayoutEffect(() => {
    const prev = shown.current
    shown.current = { start, daysShown }
    if (prev.start === start && prev.daysShown === daysShown) return
    const forward = prev.start !== start ? start > prev.start : daysShown > prev.daysShown
    glide(grid.current, { x: forward ? 28 : -28, opacity: 0.4 })
  }, [start, daysShown])

  const focusAdd = () => {
    const target = days.includes(today) ? today : days[0]
    document.getElementById(`add-${target}`)?.focus()
  }

  return (
    <div className={compact ? 'flex flex-col' : 'flex min-h-0 flex-1 flex-col'}>
      <Header days={days} today={today} maxDays={maxDays} onNewTask={focusAdd} />
      {compact ? (
        // Its height is held while it loads, so Someday below does not jump.
        <div className="h-15">{views && <DayStrip views={views} today={today} />}</div>
      ) : (
        <div
          ref={grid}
          className="grid min-h-0 flex-1 justify-center gap-3"
          style={{
            // One day reads best as a centred page, not a full-width strip (the mock).
            gridTemplateColumns:
              daysShown === 1 ? 'minmax(0, 820px)' : days.map((d) => (d === today ? 'minmax(0, 1.35fr)' : 'minmax(0, 1fr)')).join(' '),
          }}
        >
          {views?.map((view) => {
            // Its own place in the grid, so days that stay on screen do not shuffle while a new one loads.
            const at = days.indexOf(view.day)
            return (
              <div
                key={view.day}
                data-theme={dimmed ? 'light' : undefined}
                className="row-start-1 flex min-h-0 flex-col"
                style={{ gridColumnStart: at + 1 }}
              >
                <DayColumn view={view} today={today} order={at} wide={daysShown < 5} />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DaysBoard
