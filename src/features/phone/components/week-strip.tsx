'use client'

import { parts, weekdayOf, type Day } from '@/domain/dates/dates'
import type { DayView } from '@/features/days/hooks/useDays'
import { cn } from '@/lib/cn'

/** Seven days around the one shown; a dot marks days with something to do. */
const WeekStrip = ({ views, day, today, onPick }: { views: DayView[]; day: Day; today: Day; onPick: (d: Day) => void }) => (
  <div className="grid grid-cols-7 gap-1.5 px-3 pb-2" aria-label="Week">
    {views.map((v) => {
      const on = v.day === day
      return (
        <button
          key={v.day}
          type="button"
          aria-label={v.day}
          aria-pressed={on}
          onClick={() => onPick(v.day)}
          className={cn(
            'relative flex h-15 flex-col items-center justify-center rounded-[18px] transition-colors',
            on ? 'bg-primary text-on-primary' : v.day === today ? 'bg-today' : 'bg-surface-low',
          )}
        >
          <span className={cn('text-[10.5px] font-bold tracking-[0.08em] uppercase', !on && 'text-text-muted')}>{weekdayOf(v.day)}</span>
          <span className="font-display text-[19px] leading-tight font-extrabold">{parts(v.day).date}</span>
          {v.count > 0 && <span className={cn('absolute bottom-1.5 size-1 rounded-full', on ? 'bg-on-primary' : 'bg-text-muted')} />}
        </button>
      )
    })}
  </div>
)

export default WeekStrip
