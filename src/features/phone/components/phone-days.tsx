'use client'

import { useDndMonitor } from '@dnd-kit/core'
import { useLayoutEffect, useRef, useState } from 'react'
import { addDays, daysFrom, diffDays, type Day } from '@/domain/dates/dates'
import DayColumn from '@/features/days/components/day-column'
import { useDays, type DayView } from '@/features/days/hooks/useDays'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import DragLayer from '@/features/tasks/components/drag-layer'
import { cn } from '@/lib/cn'
import { feedback } from '@/lib/feedback'
import { glide, hold, offsetOf, place, speedometer } from '@/lib/motion'
import { isSideways, useOwnSwipe } from '../hooks/useOwnSwipe'
import PhoneHeader from './phone-header'
import WeekStrip from './week-strip'

/** Let go past this share of the width, or this fast (px per s), and the next day comes. */
const FAR = 0.35
const FAST = 350

/** The week strip shows seven days and slides up to a week either way. */
const AROUND = 10

/** One day at a time, with the ones beside it under your finger. The day runs behind the dock. */
const PhoneDays = () => {
  const today = useToday()
  const day = useUI((s) => s.start) ?? today
  const set = useUI((s) => s.set)
  const views = useDays(daysFrom(addDays(day, -AROUND), AROUND * 2 + 1), today)

  const go = (d: Day) => {
    if (d === day) return
    feedback('nav')
    set({ start: d === today ? null : d, selection: null })
  }

  return (
    <DragLayer>
      <div className="flex min-h-0 flex-1 animate-rise flex-col">
        <PhoneHeader day={day} away={day !== today} onToday={() => go(today)} />
        <WeekStrip views={views} day={day} today={today} onPick={go} />
        <Pager views={views} day={day} today={today} onPick={go} />
      </div>
    </DragLayer>
  )
}

/** Swipe sideways to change the day: it follows the finger, then settles on one or the other. */
const Pager = ({ views, day, today, onPick }: { views: DayView[] | undefined; day: Day; today: Day; onPick: (d: Day) => void }) => {
  const track = useRef<HTMLDivElement>(null)
  // The days on either side are only there while the page is away from its place.
  const [beside, setBeside] = useState(false)
  const from = useRef<{ x: number; y: number } | null>(null)
  /** Where the page was when the finger took it: not home, when it is caught on its way. */
  const swipe = useRef<{ base: number } | null>(null)
  const [speed] = useState(speedometer)
  /** The day about to be shown was swiped to, with this speed. */
  const thrown = useRef<number | null>(null)

  const box = useRef<HTMLDivElement>(null)
  useOwnSwipe(box, from, swipe)

  // A task was picked up: the finger is moving that now.
  useDndMonitor({ onDragStart: () => (from.current = null) })

  const shown = useRef(day)
  useLayoutEffect(() => {
    const el = track.current
    const by = Math.sign(diffDays(shown.current, day))
    shown.current = day
    if (!el || by === 0) return
    const vx = thrown.current
    thrown.current = null
    // Swiped: the day that was beside is the page now, in the same place on screen, and carries on from there.
    if (vx !== null) glide(el, { x: by * el.offsetWidth, vx, onRest: () => setBeside(false) })
    else {
      setBeside(false)
      glide(el, { x: by * 32, opacity: 0.3 })
    }
  }, [day])

  const letGo = (cancelled: boolean, now: number) => {
    const s = swipe.current
    from.current = null
    swipe.current = null
    if (!s) return
    const el = track.current!
    const at = offsetOf(el).x
    const vx = cancelled ? 0 : speed.read(now)
    const turned = !cancelled && at !== 0 && (Math.abs(vx) > FAST ? vx * at > 0 : Math.abs(at) > el.offsetWidth * FAR)
    if (!turned) return glide(el, { vx, onRest: () => setBeside(false) })
    thrown.current = vx
    onPick(addDays(day, at < 0 ? 1 : -1))
  }

  const days = beside ? [addDays(day, -1), day, addDays(day, 1)] : [day]
  return (
    <div
      ref={box}
      className="min-h-0 flex-1 [touch-action:pan-y] overflow-hidden"
      onTouchStart={(e) => {
        // On a task, a sideways swipe is the task's (react-bits/swipe-row).
        const free = e.touches.length === 1 && !(e.target as Element).closest('[data-swipe-row]')
        from.current = free ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
      }}
      onTouchMove={(e) => {
        if (!from.current) return
        const { clientX: x, clientY: y } = e.touches[0]
        const dx = x - from.current.x
        const dy = y - from.current.y
        if (!swipe.current) {
          if (Math.hypot(dx, dy) < 10) return
          // The first move decides: sideways turns the page, anything else scrolls the day.
          if (!isSideways(dx, dy)) {
            from.current = null
            return
          }
          // Starts from here, so the page does not jump by what it took to decide.
          from.current = { x, y }
          swipe.current = { base: hold(track.current!).x }
          speed.reset()
          speed.add(e.timeStamp, x)
          setBeside(true)
          return
        }
        speed.add(e.timeStamp, x)
        // Only the days beside this one are drawn.
        const width = track.current!.offsetWidth
        place(track.current!, { x: Math.max(-width, Math.min(width, swipe.current.base + dx)) })
      }}
      onTouchEnd={(e) => letGo(false, e.timeStamp)}
      onTouchCancel={(e) => letGo(true, e.timeStamp)}
    >
      <div ref={track} className="relative h-full">
        {days.map((d) => {
          const view = views?.find((v) => v.day === d)
          return (
            <div
              key={d}
              inert={d !== day}
              className={cn(
                'flex h-full flex-col px-2.5',
                d !== day && 'absolute inset-0',
                d < day && '-translate-x-full',
                d > day && 'translate-x-full',
              )}
            >
              {view && <DayColumn view={view} today={today} order={diffDays(day, d)} phone />}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default PhoneDays
