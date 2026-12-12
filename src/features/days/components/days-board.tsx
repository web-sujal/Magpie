'use client'

import { useState } from 'react'
import { cn } from '@/lib/cn'

import { daysFrom } from '@/domain/dates/dates'
import Header from '@/features/shell/components/header'
import { useNarrowDesktop } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI, type DaysShown } from '@/features/shell/store'
import { useDays } from '../hooks/useDays'
import DayColumn from './day-column'
import DayStrip from './day-strip'

const MOTION = { 'slide-l': 'animate-slide-l', 'slide-r': 'animate-slide-r', rise: 'animate-rise' }

/** Desktop days: header plus 1, 3 or 5 columns, today 1.35× as wide. */
const DaysBoard = ({ compact = false }: { compact?: boolean }) => {
  const today = useToday()
  const narrow = useNarrowDesktop()
  const maxDays: DaysShown = narrow ? 3 : 5
  const daysShown = Math.min(
    useUI((s) => s.daysShown),
    maxDays,
  ) as DaysShown
  const start = useUI((s) => s.start) ?? today
  const days = daysFrom(start, compact ? 7 : daysShown)
  const views = useDays(days, today)

  // Moving between days slides the columns in from that side; changing 1/3/5 pops them in one after another.
  const [prev, setPrev] = useState({ start, daysShown })
  const [motion, setMotion] = useState<{ key: number; kind: 'slide-l' | 'slide-r' | 'rise' } | null>(null)
  if (prev.start !== start || prev.daysShown !== daysShown) {
    setPrev({ start, daysShown })
    setMotion({
      key: (motion?.key ?? 0) + 1,
      kind: prev.daysShown !== daysShown ? 'rise' : start > prev.start ? 'slide-r' : 'slide-l',
    })
  }

  const focusAdd = () => {
    const target = days.includes(today) ? today : days[0]
    document.getElementById(`add-${target}`)?.focus()
  }

  return (
    <div className={compact ? 'flex flex-col' : 'flex min-h-0 flex-1 flex-col'}>
      <Header days={days} today={today} maxDays={maxDays} onNewTask={focusAdd} />
      {compact ? (
        views && <DayStrip views={views} today={today} />
      ) : (
        <div
          key={motion?.key ?? 0}
          className="grid min-h-0 flex-1 gap-3"
          style={{ gridTemplateColumns: days.map((d) => (d === today && daysShown > 1 ? '1.35fr' : '1fr')).join(' ') }}
        >
          {views?.map((view, i) => (
            <div
              key={view.day}
              className={cn('flex min-h-0 flex-col [animation-fill-mode:backwards]', motion && MOTION[motion.kind])}
              style={motion?.kind === 'rise' ? { animationDelay: `${i * 45}ms` } : undefined}
            >
              <DayColumn view={view} today={today} order={i} wide={daysShown < 5} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default DaysBoard
