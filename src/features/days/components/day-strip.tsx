'use client'

import { addDays, parts, weekdayOf, type Day } from '@/domain/dates/dates'
import { useSomedaySize } from '@/features/someday/hooks/useSomedaySize'
import { cn } from '@/lib/cn'
import { useDropTarget } from '@/features/tasks/hooks/useDropTarget'
import type { DayView } from '../hooks/useDays'

const FULL = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' }
const rel = (day: Day, today: Day) => (day === today ? 'Today' : day === addDays(today, 1) ? 'Tomorrow' : null)

/** With Someday at full size the days shrink to a strip of targets. */
const DayStrip = ({ views, today }: { views: DayView[]; today: Day }) => (
  <div className="flex gap-2" aria-label="Days">
    {views.map((v) => (
      <Chip key={v.day} v={v} today={today} />
    ))}
  </div>
)

const Chip = ({ v, today }: { v: DayView; today: Day }) => {
  const [, setSize] = useSomedaySize()
  const { setNodeRef: dropRef, isOver } = useDropTarget({ day: v.day }, v.open.length)
  return (
    <button
      ref={dropRef}
      type="button"
      onClick={() => setSize('half', { start: v.day === today ? null : v.day })}
      className={cn(
        'flex h-15 min-w-0 flex-1 items-center gap-2.5 rounded-[20px] px-3.5 text-left transition-[border-radius,background-color,transform] duration-350 ease-spring active:rounded-[30px]',
        isOver
          ? 'scale-[1.04] rounded-[30px] bg-primary text-on-primary'
          : v.day === today
            ? 'bg-today hover:bg-surface-high'
            : 'bg-surface-low hover:bg-surface-high',
      )}
    >
      <span className={cn('font-display text-[24px] leading-none font-extrabold', v.day === today && !isOver && 'text-primary')}>
        {parts(v.day).date}
      </span>
      <span className={cn('min-w-0 truncate text-[12.5px] leading-tight font-semibold', !isOver && 'text-text-muted')}>
        {rel(v.day, today) ?? FULL[weekdayOf(v.day)]}
        <br />
        {v.count > 0 ? `${v.count} to do` : 'Clear'}
      </span>
    </button>
  )
}

export default DayStrip
