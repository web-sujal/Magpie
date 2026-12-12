'use client'

import { useRef, useState } from 'react'
import { addDays, daysFrom } from '@/domain/dates/dates'
import DayColumn from '@/features/days/components/day-column'
import { useDays } from '@/features/days/hooks/useDays'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'
import { feedback } from '@/lib/feedback'
import PhoneHeader from './phone-header'
import WeekStrip from './week-strip'

/** One day at a time: swipe sideways to change it. The day runs behind the dock. */
const PhoneDays = ({ initial }: { initial: string }) => {
  const today = useToday()
  const day = useUI((s) => s.start) ?? today
  const set = useUI((s) => s.set)
  const views = useDays(daysFrom(addDays(day, -3), 7), today)
  const start = useRef<{ x: number; y: number } | null>(null)
  const [shift, setShift] = useState(0)
  const [dragging, setDragging] = useState(false)
  // The new day slides in from the side it came from.
  const [enter, setEnter] = useState<'animate-slide-r' | 'animate-slide-l' | ''>('')

  const go = (d: string) => {
    if (d === day) return
    setEnter(d > day ? 'animate-slide-r' : 'animate-slide-l')
    feedback('nav')
    set({ start: d === today ? null : d, selection: null })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PhoneHeader day={day} away={day !== today} onToday={() => go(today)} initial={initial} />
      {views && <WeekStrip views={views} day={day} today={today} onPick={go} />}
      <div
        className="flex min-h-0 flex-1 [touch-action:pan-y] flex-col px-2.5"
        style={{
          transform: shift ? `translateX(${shift}px)` : undefined,
          opacity: shift ? 1 - Math.min(Math.abs(shift) / 600, 0.35) : undefined,
          transition: dragging ? 'none' : 'transform 0.45s var(--ease-spring), opacity 0.2s',
        }}
        onTouchStart={(e) => (start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchMove={(e) => {
          const s = start.current
          if (!s) return
          const dx = e.touches[0].clientX - s.x
          const dy = e.touches[0].clientY - s.y
          if (Math.abs(dx) > Math.abs(dy) * 1.4 && Math.abs(dx) > 12) {
            setDragging(true)
            setShift(dx * 0.75)
          } else if (Math.abs(dy) > 16 && !shift) start.current = null
        }}
        onTouchEnd={() => {
          const swiped = Math.abs(shift) > 50
          if (swiped) go(addDays(day, shift < 0 ? 1 : -1))
          start.current = null
          // A swipe hands over to the slide-in; a short drag springs back.
          setDragging(swiped)
          setShift(0)
          if (swiped) requestAnimationFrame(() => setDragging(false))
        }}
      >
        {views?.[3] && (
          <div key={day} className={cn('flex min-h-0 flex-1 flex-col', enter)}>
            <DayColumn view={views[3]} today={today} order={0} phone />
          </div>
        )}
      </div>
    </div>
  )
}

export default PhoneDays
