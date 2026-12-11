'use client'

import { parts, weekdayOf, type Day } from '@/domain/dates/dates'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'
import type { DayView } from '../hooks/useDays'

/** With Someday at full size the days shrink to a strip of targets. */
const DayStrip = ({ views, today }: { views: DayView[]; today: Day }) => {
  const set = useUI((s) => s.set)
  return (
    <div className="flex gap-2" aria-label="Days">
      {views.map((v) => (
        <button
          key={v.day}
          type="button"
          data-drop-day={v.day}
          onClick={() => set({ somedaySize: 'half', start: v.day === today ? null : v.day })}
          className={cn('flex flex-1 items-center gap-3 rounded-[20px] px-4 py-2.5 text-left', v.day === today ? 'bg-today' : 'bg-surface-low hover:bg-surface')}
        >
          <span className={cn('font-display text-[26px] leading-none font-extrabold', v.day === today && 'text-primary')}>{parts(v.day).date}</span>
          <span className="text-[12px] font-bold tracking-[0.12em] uppercase">{weekdayOf(v.day)}</span>
          {v.count > 0 && <span className="ml-auto text-[12px] font-semibold text-text-muted">{v.count}</span>}
        </button>
      ))}
    </div>
  )
}

export default DayStrip
