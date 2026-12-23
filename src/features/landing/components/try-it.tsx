'use client'

import { useRef, type ComponentProps } from 'react'
import { ArrowUp } from '@/components/icons'
import { dayName, parts, shortDate, WEEKDAY_NAMES, weekdayOf } from '@/domain/dates/dates'
import { timeOf } from '@/domain/dates/time'
import { parseQuickAdd } from '@/domain/tasks/quick-add'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import TypedHint from '@/features/tasks/components/typed-hint'
import TypedInput from '@/features/tasks/components/typed-input'
import { useTyped } from '@/features/tasks/hooks/useTyped'
import { cn } from '@/lib/cn'
import { useBoard } from '../hooks/useBoard'
import { useLeaving } from '../hooks/useScrub'
import { useTypingDemo } from '../hooks/useTypingDemo'
import { motion, useTransform, type MotionValue } from 'motion/react'
import DayHead from './day-head'
import DemoRow from './demo-row'

/** Longest a visitor's task can be here: two lines of a column. */
const MOST_LETTERS = 90
const SCROLL_AFTER_MS = 80

/** The days hang back one after the other as the page moves on. Down, never up over the field. */
const Drift = ({ p, by, ...rest }: { p: MotionValue<number>; by: number } & ComponentProps<typeof motion.section>) => {
  const y = useTransform(p, [0, 1], [0, by * 40])
  return <motion.section style={{ y }} {...rest} />
}

/** The planner's own field and its own understanding of dates, with a few days under it. Nothing is saved. */
const TryIt = () => {
  const today = useToday()
  const typed = useTyped(today)
  const board = useBoard(today)
  const field = useRef<HTMLDivElement>(null)
  const days = useRef<HTMLDivElement>(null)
  const phone = usePhone()
  const leaving = useLeaving(700)

  const add = (text: string) => {
    const parsed = parseQuickAdd(text, { today, day: today, now: timeOf(new Date()), dismissed: typed.dismissed })
    if (!parsed) return
    const day = board.add(parsed)
    typed.set('')
    // On the phone one day shows at a time: bring the right one over, once the new row is laid out (the browser snaps back to the old day then).
    setTimeout(() => {
      const column = days.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)
      if (column) days.current?.scrollTo({ left: column.offsetLeft - days.current.offsetLeft - 20, behavior: 'smooth' })
    }, SCROLL_AFTER_MS)
  }
  const demo = useTypingDemo(typed.set, add)
  const takeOver = () => {
    if (!demo.playing) return
    demo.stop()
    typed.set('')
  }

  return (
    <div>
      <div ref={field} className="relative flex h-18 items-center rounded-[28px] bg-bg pr-2 text-text lg:h-20 lg:rounded-[32px]">
        <TypedInput
          typed={typed}
          aria-label="Try it: type a task"
          placeholder="Try “gym every monday”"
          maxLength={MOST_LETTERS}
          enterKeyHint="send"
          autoComplete="off"
          onPointerDown={takeOver}
          onFocus={takeOver}
          onKeyDown={(e) => e.key === 'Enter' && add(typed.value)}
          className="px-4 text-[18px] font-semibold sm:px-6 lg:text-[24px]"
        />
        <button
          type="button"
          aria-label="Add"
          onClick={() => {
            demo.stop()
            add(typed.value)
          }}
          disabled={!typed.value.trim()}
          className="grid size-14 shrink-0 place-items-center rounded-[20px] bg-primary text-on-primary transition-morph active:scale-[0.94] active:rounded-[28px] disabled:bg-surface-high disabled:text-text-muted lg:size-16 lg:rounded-[24px]"
        >
          <ArrowUp className="size-6" />
        </button>
        {/* The examples would be read out letter by letter. */}
        <div aria-hidden={demo.playing}>
          <TypedHint
            typed={typed}
            className="top-[calc(100%-10px)] left-5 z-20 max-w-[calc(100%-2.5rem)] px-3.5 py-1.5 text-[14px] sm:left-7"
          />
        </div>
      </div>

      <div
        ref={days}
        className="-mx-5 mt-5 flex snap-x scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 min-[761px]:mx-0 min-[761px]:grid min-[761px]:grid-cols-2 min-[761px]:overflow-visible min-[761px]:px-0 sm:-mx-10 sm:scroll-px-10 sm:px-10 lg:grid-cols-4"
      >
        {board.columns.map(({ day, tasks, open }, i) => {
          const isToday = day === today
          const near = dayName(day, today)
          return (
            <Drift
              key={day}
              p={leaving}
              by={phone ? 0 : i}
              data-day={day}
              aria-label={near}
              className={cn(
                // Holds its hidden label, which would widen the page from outside the scroller.
                'relative min-h-68 w-[80vw] max-w-90 shrink-0 snap-start rounded-column px-2.5 pt-4 pb-3 text-text min-[761px]:w-auto min-[761px]:max-w-none',
                isToday ? 'on-today bg-today' : 'bg-surface-low',
              )}
            >
              <DayHead
                date={parts(day).date}
                name={WEEKDAY_NAMES[weekdayOf(day)]}
                sub={near === 'Today' || near === 'Tomorrow' ? near : shortDate(day)}
                today={isToday}
              />
              <span className="sr-only">{open} to do</span>
              <ul>
                {tasks.map((task) => (
                  <DemoRow key={task.id} task={task} field={field} onToggle={() => board.toggle(task.id)} />
                ))}
              </ul>
            </Drift>
          )
        })}
      </div>
    </div>
  )
}

export default TryIt
