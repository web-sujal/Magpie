'use client'

import { useRef, useState } from 'react'
import { addDays, daysFrom } from '@/domain/dates/dates'
import DayColumn from '@/features/days/components/day-column'
import { useDays } from '@/features/days/hooks/useDays'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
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

  const go = (d: string) => set({ start: d === today ? null : d, selection: null })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PhoneHeader day={day} away={day !== today} onToday={() => go(today)} initial={initial} />
      {views && <WeekStrip views={views} day={day} today={today} onPick={go} />}
      <div
        className="flex min-h-0 flex-1 [touch-action:pan-y] flex-col px-2.5"
        style={{
          transform: shift ? `translateX(${shift}px)` : undefined,
          transition: shift ? 'none' : 'transform 0.3s var(--ease-emphasized)',
        }}
        onTouchStart={(e) => (start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchMove={(e) => {
          const s = start.current
          if (!s) return
          const dx = e.touches[0].clientX - s.x
          const dy = e.touches[0].clientY - s.y
          if (Math.abs(dx) > Math.abs(dy) * 1.4 && Math.abs(dx) > 12) setShift(dx * 0.6)
          else if (Math.abs(dy) > 16 && !shift) start.current = null
        }}
        onTouchEnd={() => {
          if (Math.abs(shift) > 50) go(addDays(day, shift < 0 ? 1 : -1))
          start.current = null
          setShift(0)
        }}
      >
        {views?.[3] && <DayColumn view={views[3]} today={today} order={0} phone />}
      </div>
    </div>
  )
}

export default PhoneDays
