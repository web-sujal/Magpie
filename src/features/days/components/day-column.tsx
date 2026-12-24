'use client'

import { diffDays, parts, WEEKDAY_NAMES, weekdayOf, type Day } from '@/domain/dates/dates'
import { cn } from '@/lib/cn'
import AddTask from '@/features/tasks/components/add-task'
import TaskList from '@/features/tasks/components/task-list'
import { placeKey } from '@/features/tasks/hooks/drop'
import { useDropTarget } from '@/features/tasks/hooks/useDropTarget'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import type { DayView } from '../hooks/useDays'
import { useNewHere } from '../hooks/useNewHere'
import EmptyDay from './empty-day'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const NEAR: Record<string, string> = { '0': 'Today', '1': 'Tomorrow', '-1': 'Yesterday' }

/** How far off a day is. Past two weeks a count of days says little, so the month takes over. */
const subLabel = (day: Day, today: Day) => {
  const away = diffDays(today, day)
  if (Math.abs(away) > 14) return MONTHS[parts(day).month - 1]
  return NEAR[away] ?? (away > 0 ? `In ${away} days` : `${-away} days ago`)
}

/** The last open task can be ticked at breakfast, so the send-off follows the clock. */
const restOfDay = () => (new Date().getHours() < 17 ? 'day' : 'evening')

/** The one thing worth knowing on a first visit: the date can be typed. */
const FIRST_HINT = 'Type it how you’d say it, like “Call mum tomorrow at 6pm”.'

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
  const newHere = useNewHere()
  const empty = view.open.length === 0 && view.done.length === 0
  const { setNodeRef: dropRef, isOver } = useDropTarget({ day: view.day }, view.open.length)

  return (
    <section
      ref={dropRef}
      aria-label={view.day}
      data-place={placeKey({ day: view.day })}
      className={cn(
        '@container flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-column outline-2 -outline-offset-2 transition-[outline-color] duration-120',
        isToday ? 'on-today bg-today [--row-bg:var(--today)]' : 'bg-surface-low [--row-bg:var(--surface-low)]',
        isOver ? 'outline-primary' : 'outline-transparent',
        phone && 'flex-1 rounded-b-none',
      )}
    >
      <header className="flex items-center gap-3 px-4.5 pt-4 pb-2">
        <span
          className={cn(
            'grid h-13.5 min-w-13.5 place-items-center font-display text-[40px] leading-none font-extrabold tracking-tight',
            isToday && 'rounded-[20px_20px_20px_6px] bg-primary px-1.5 text-on-primary',
          )}
        >
          {parts(view.day).date}
        </span>
        <span className="flex flex-col gap-1">
          <span className={cn('text-[13px] leading-none font-bold tracking-[0.1em] uppercase', isToday && 'text-primary')}>
            {phone || wide ? (
              <>
                {/* Spelled out only where the column has room for it beside the count. */}
                <span className="hidden @min-[250px]:inline">{WEEKDAY_NAMES[weekdayOf(view.day)]}</span>
                <span className="@min-[250px]:hidden">{weekdayOf(view.day)}</span>
              </>
            ) : (
              weekdayOf(view.day)
            )}
          </span>
          <span className="text-[13px] leading-[1.1] font-medium text-text-muted">{subLabel(view.day, today)}</span>
        </span>
        {view.count > 0 && <span className="ml-auto shrink-0 text-[12px] font-semibold text-text-muted">{view.count} to do</span>}
      </header>

      <div className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pt-1', phone ? 'pb-40' : 'scroll-fade pb-4.5')}>
        {empty ? (
          <EmptyDay active={isOver} hint={isToday && newHere ? FIRST_HINT : undefined} />
        ) : (
          <TaskList view={view} place={{ day: view.day }} order={order} />
        )}
        {isToday && view.open.length === 0 && view.done.length > 0 && (
          <p className="animate-rise px-2 pt-5 font-display text-[16px] leading-snug font-bold text-balance">
            That&apos;s everything. Go enjoy your {restOfDay()}.
          </p>
        )}
      </div>

      {!phone && (
        <div className="px-2.5 pb-3">
          <AddTask
            id={`add-${view.day}`}
            day={view.day}
            onAdd={(text, dismissed) => void actions.add({ day: view.day }, text, dismissed)}
          />
        </div>
      )}
    </section>
  )
}

export default DayColumn
