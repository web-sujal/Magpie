'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { addDays, dayName, daysFrom, diffDays, parts, weekdayOf, type Day } from '@/domain/dates/dates'
import type { DayView } from '@/features/days/hooks/useDays'
import { useDropTarget } from '@/features/tasks/hooks/useDropTarget'
import { cn } from '@/lib/cn'
import { haptic } from '@/lib/feedback'
import { glide, hold, place, speedometer } from '@/lib/motion'
import { useOwnSwipe } from '../hooks/useOwnSwipe'

/** A flick (px per s) goes a whole week. */
const FAST = 500

type Props = { views: DayView[] | undefined; day: Day; today: Day; onPick: (d: Day) => void }

/**
 * Seven days with the one shown in the middle; a dot marks days with something to do. Slide it like a wheel:
 * each day passing the middle is felt, and the one left there is shown. A task can be dropped on any of them.
 */
const WeekStrip = ({ views, day, today, onPick }: Props) => {
  const row = useRef<HTMLDivElement>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  /** `base` is where the row was when the finger took it: not home, when it is caught on its way. */
  const slide = useRef<{ base: number; notch: number } | null>(null)
  const [speed] = useState(speedometer)
  const thrown = useRef<number | undefined>(undefined)
  const box = useRef<HTMLDivElement>(null)
  useOwnSwipe(box, from, slide)
  const cell = () => row.current!.offsetWidth / 7

  const shown = useRef(day)
  useLayoutEffect(() => {
    const by = diffDays(shown.current, day)
    shown.current = day
    if (!row.current || by === 0) return
    // It goes on from where the finger left it. Further than the days drawn on either side, a week's worth of travel says enough.
    glide(row.current, { x: Math.max(-7, Math.min(7, by)) * cell(), vx: thrown.current })
    thrown.current = undefined
  }, [day])

  const end = (cancelled: boolean, now: number) => {
    const s = slide.current
    from.current = null
    slide.current = null
    if (!s || !row.current) return
    const vx = speed.read(now)
    const by = cancelled ? 0 : Math.abs(vx) > FAST ? -7 * Math.sign(vx) : -s.notch
    if (by === 0) glide(row.current, { vx })
    else {
      thrown.current = vx
      onPick(addDays(day, by))
    }
  }

  return (
    <div
      ref={box}
      role="group"
      aria-label="Week"
      className="shrink-0 [touch-action:pan-y] overflow-hidden px-2 pb-2"
      onTouchStart={(e) => (from.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)}
      onTouchMove={(e) => {
        if (!from.current) return
        const x = e.touches[0].clientX
        const dx = x - from.current.x
        if (!slide.current) {
          if (Math.abs(dx) < 8) return
          slide.current = { base: hold(row.current!).x, notch: 0 }
          speed.reset()
        }
        const s = slide.current
        // At most a week each way: that is how far the row goes.
        const at = Math.max(-7 * cell(), Math.min(7 * cell(), s.base + dx))
        const notch = Math.round(at / cell())
        if (notch !== s.notch) haptic('step')
        s.notch = notch
        speed.add(e.timeStamp, x)
        place(row.current!, { x: at })
      }}
      onTouchEnd={(e) => end(false, e.timeStamp)}
      onTouchCancel={(e) => end(true, e.timeStamp)}
    >
      <div ref={row} className="relative flex h-16">
        {daysFrom(addDays(day, -10), 21).map((d, i) => (
          <DayCell
            key={d}
            d={d}
            // Seven in view; the rest wait on either side.
            style={{ left: `${((i - 7) / 7) * 100}%` }}
            hidden={i < 7 || i > 13}
            view={views?.find((v) => v.day === d)}
            on={d === day}
            today={today}
            onPick={onPick}
          />
        ))}
      </div>
    </div>
  )
}

type CellProps = {
  d: Day
  view: DayView | undefined
  on: boolean
  hidden: boolean
  today: Day
  style: React.CSSProperties
  onPick: (d: Day) => void
}

const DayCell = ({ d, view, on, hidden, today, style, onPick }: CellProps) => {
  // The day shown is below and takes drops itself.
  const { setNodeRef, isOver } = useDropTarget({ day: d }, view?.open.length ?? 0, { id: `week:${d}`, disabled: on || hidden, week: true })
  const over = isOver && !on
  return (
    <div className="absolute inset-y-0 w-1/7 px-[3px]" style={style} inert={hidden}>
      <button
        ref={setNodeRef}
        type="button"
        aria-label={`${dayName(d, today)}${view?.count ? `, ${view.count} to do` : ''}`}
        aria-pressed={on}
        onClick={() => onPick(d)}
        className={cn(
          'relative flex size-full flex-col items-center justify-center pb-1.5 transition-morph',
          on || over ? 'rounded-[26px]' : 'rounded-[16px] active:rounded-[26px]',
          over
            ? 'scale-110 bg-primary-container text-on-primary-container'
            : on
              ? 'bg-primary text-on-primary'
              : d === today
                ? 'bg-today'
                : 'bg-surface-low',
        )}
      >
        <span className={cn('text-[12px] font-bold capitalize', !on && !over && 'text-text-muted')}>{weekdayOf(d)}</span>
        <span className="font-display text-[20px] leading-tight font-extrabold tabular-nums">{parts(d).date}</span>
        {!!view?.count && <span className={cn('absolute bottom-1.5 size-1 rounded-full', on ? 'bg-on-primary' : 'bg-text-muted')} />}
      </button>
    </div>
  )
}

export default WeekStrip
