'use client'

import { addDays, parts, WEEKDAY_NAMES, weekdayOf, type Day } from '@/domain/dates/dates'
import { cn } from '@/lib/cn'
import AddTask from '@/features/tasks/components/add-task'
import TaskList from '@/features/tasks/components/task-list'
import { useDropTarget } from '@/features/tasks/hooks/useDropTarget'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import type { DayView } from '../hooks/useDays'
import EmptyDay from './empty-day'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const subLabel = (day: Day, today: Day) =>
  day === today ? 'Today' : day === addDays(today, 1) ? 'Tomorrow' : day === addDays(today, -1) ? 'Yesterday' : MONTHS[parts(day).month - 1]

const DayColumn = ({
  view,
  today,
  order,
  phone,
  wide,
}: {
  view: DayView
  today: Day
  order: number
  phone?: boolean
  /** Fewer, wider columns: spell the weekday out. */
  wide?: boolean
}) => {
  const actions = useTaskActions()
  const isToday = view.day === today
  const empty = view.open.length === 0 && view.done.length === 0
  const { setNodeRef: dropRef, isOver } = useDropTarget({ day: view.day }, view.open.length)

  return (
    <section
      ref={dropRef}
      aria-label={view.day}
      className={cn(
        'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-column outline-2 -outline-offset-2 transition-[outline-color,background-color]',
        isToday ? 'bg-today' : 'bg-surface-low',
        isOver ? 'outline-primary' : 'outline-transparent',
        phone && 'flex-1 rounded-b-none',
      )}
    >
      <header className="flex items-center gap-3 px-4.5 pt-4 pb-2">
        <span
          className={cn(
            'grid h-13.5 min-w-13.5 place-items-center font-display tabular-nums text-[40px] leading-none font-extrabold tracking-tight',
            isToday && 'rounded-[20px_20px_20px_6px] bg-primary px-1.5 text-on-primary',
          )}
        >
          {parts(view.day).date}
        </span>
        <span className="flex flex-col gap-0.5">
          <span className={cn('text-[13px] leading-none font-bold tracking-[0.12em] uppercase', isToday && 'text-primary')}>
            {phone || wide ? WEEKDAY_NAMES[weekdayOf(view.day)] : weekdayOf(view.day)}
          </span>
          <span className="text-[13px] leading-[1.1] font-medium text-text-muted">{subLabel(view.day, today)}</span>
        </span>
        {view.count > 0 && <span className="ml-auto text-[12px] font-semibold text-text-muted tabular-nums">{view.count} to do</span>}
      </header>

      <div className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pt-1', phone ? 'pb-40' : 'pb-1')}>
        {empty ? <EmptyDay active={isOver} /> : <TaskList view={view} place={{ day: view.day }} order={order} />}
        {isToday && view.open.length === 0 && view.done.length > 0 && (
          <p className="px-3 pt-4 text-[14px] font-semibold text-text-muted">That&apos;s everything. Go enjoy your evening.</p>
        )}
      </div>

      {!phone && (
        <div className="px-2.5 pb-3">
          <AddTask id={`add-${view.day}`} allowRepeat onAdd={(text) => void actions.add({ day: view.day }, text)} />
        </div>
      )}
    </section>
  )
}

export default DayColumn
