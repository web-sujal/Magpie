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
import { glide } from '@/lib/motion'
import { isSideways, useOwnSwipe } from '../hooks/useOwnSwipe'
import PhoneHeader from './phone-header'
import WeekStrip from './week-strip'

/** Let go past this share of the width, or this fast (px per ms), and the next day comes. */
const FAR = 0.35
const FAST = 0.35
const SETTLE = { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' } as const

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
  // The days on either side are only there while a finger is moving them.
  const [beside, setBeside] = useState(false)
  const from = useRef<{ x: number; y: number } | null>(null)
  const swipe = useRef<{ dx: number; x: number; at: number; speed: number } | null>(null)
  // The swipe on its way to its day. A new touch lands it at once.
  const landing = useRef<(() => void) | null>(null)
  const swiped = useRef(false)

  const box = useRef<HTMLDivElement>(null)
  useOwnSwipe(box, from, swipe)

  // A task was picked up: the finger is moving that now.
  useDndMonitor({ onDragStart: () => (from.current = null) })

  const shown = useRef(day)
  useLayoutEffect(() => {
    const el = track.current
    const by = diffDays(shown.current, day)
    shown.current = day
    if (!el || by === 0) return
    if (swiped.current) {
      // The day that was beside is the page now, in the same place on screen.
      swiped.current = false
      el.getAnimations().forEach((a) => a.cancel())
      el.style.transform = ''
    } else glide(el, { x: by > 0 ? 32 : -32, opacity: 0.3 })
  }, [day])

  const settle = (to: -1 | 0 | 1) => {
    const el = track.current!
    const at = el.style.transform || 'none'
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const land = () => {
      if (landing.current !== land) return
      landing.current = null
      if (to) {
        swiped.current = true
        onPick(addDays(day, to))
      } else {
        el.getAnimations().forEach((a) => a.cancel())
        el.style.transform = ''
      }
      setBeside(false)
    }
    landing.current = land
    el.animate([{ transform: at }, { transform: `translateX(${-to * 100}%)` }], {
      ...SETTLE,
      duration: still ? 0 : SETTLE.duration,
    }).onfinish = land
  }

  const days = beside ? [addDays(day, -1), day, addDays(day, 1)] : [day]
  return (
    <div
      ref={box}
      className="min-h-0 flex-1 [touch-action:pan-y] overflow-hidden"
      onTouchStart={(e) => {
        landing.current?.()
        from.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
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
          swipe.current = { dx: 0, x, at: e.timeStamp, speed: 0 }
          setBeside(true)
          return
        }
        const s = swipe.current
        swipe.current = { dx, x, at: e.timeStamp, speed: (x - s.x) / Math.max(1, e.timeStamp - s.at) }
        track.current!.style.transform = `translateX(${dx}px)`
      }}
      onTouchEnd={(e) => {
        const s = swipe.current
        from.current = null
        swipe.current = null
        if (!s) return
        const speed = e.timeStamp - s.at < 80 ? s.speed : 0
        const turned = Math.abs(speed) > FAST ? speed * s.dx > 0 : Math.abs(s.dx) > track.current!.offsetWidth * FAR
        settle(!turned ? 0 : s.dx < 0 ? 1 : -1)
      }}
      onTouchCancel={() => {
        from.current = null
        if (swipe.current) settle(0)
        swipe.current = null
      }}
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
