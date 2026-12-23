'use client'

import { useLayoutEffect, useRef, type RefObject } from 'react'
import { Bell, Repeat2 } from '@/components/icons'
import SpringCheck, { SpringStrike, SpringWord, useSpringCheck } from '@/components/react-bits/spring-check'
import { timeLabel } from '@/domain/dates/time'
import { HIGHLIGHT_CLASS } from '@/features/tasks/components/task-row'
import { cn } from '@/lib/cn'
import type { DemoTask } from '../hooks/useBoard'

const FLIGHT = { duration: 560, easing: 'cubic-bezier(0.2, 0, 0, 1)' }

/** A task as the planner draws it. A typed one flies here from the field it was typed in. */
const DemoRow = ({ task, field, onToggle }: { task: DemoTask; field: RefObject<HTMLElement | null>; onToggle: () => void }) => {
  const row = useRef<HTMLLIElement>(null)
  const done = !!task.done
  const t = useSpringCheck(done)

  useLayoutEffect(() => {
    const el = row.current
    if (!task.typed || !el || !field.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const from = field.current.getBoundingClientRect()
    const to = el.getBoundingClientRect()
    // On the phone the days scroll sideways and cut off what is above them, so it only drops in.
    const away = matchMedia('(max-width: 760px)').matches ? '0, -28px' : `${from.left - to.left}px, ${from.top - to.top}px`
    const teal = getComputedStyle(el).getPropertyValue('--tertiary-container')
    const flight = el.animate(
      [
        { transform: `translate(${away})`, backgroundColor: teal, zIndex: 10 },
        { transform: 'none', backgroundColor: teal, zIndex: 10, offset: 0.7 },
        { transform: 'none', backgroundColor: 'transparent', zIndex: 10 },
      ],
      { ...FLIGHT, duration: FLIGHT.duration * 1.6 },
    )
    return () => flight.cancel()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it lands
  }, [])

  return (
    <li
      ref={row}
      className={cn('relative flex items-start gap-2.75 rounded-row p-2.25', task.highlight && HIGHLIGHT_CLASS[task.highlight])}
    >
      <SpringCheck t={t} checked={done} onChange={onToggle} label={`${task.text}, done`} tinted={!!task.highlight} />
      <SpringWord t={t} keep={!!task.highlight} className="min-w-0 pt-0.5 text-[15px] leading-5 font-medium break-words">
        <SpringStrike t={t}>{task.text}</SpringStrike>
        {task.time && (
          <span className="ml-2 inline-flex items-center gap-1 align-bottom text-[13px] whitespace-nowrap text-text-muted">
            <Bell className="size-4" />
            {timeLabel(task.time)}
          </span>
        )}
        {task.repeats && <Repeat2 className="ml-2 inline size-4 align-text-bottom text-text-muted" />}
      </SpringWord>
    </li>
  )
}

export default DemoRow
