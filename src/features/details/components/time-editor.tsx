'use client'

import { useState } from 'react'
import type { Day } from '@/domain/dates/dates'
import { isTime, timeLabel, type Time } from '@/domain/dates/time'
import { cn } from '@/lib/cn'

const QUICK: Time[] = ['09:00', '13:00', '17:00', '20:00']

type Props = { value: Time | null; day: Day | null; repeats: boolean; onChange: (time: Time | null) => void }

/** A few usual times, or any exact one. */
const TimeEditor = ({ value, day, repeats, onChange }: Props) => {
  // The time field is empty while it is half typed; save only whole times.
  const [draft, setDraft] = useState<string | null>(null)
  if (!day) return <p className="text-[13.5px] text-text-muted">Put it on a day to be reminded.</p>
  const save = () => {
    if (draft !== null && isTime(draft) && draft !== value) onChange(draft)
    setDraft(null)
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={value === t}
            onClick={() => onChange(t)}
            className={cn(
              'h-9 rounded-full px-3.5 text-[13px] font-bold',
              value === t ? 'bg-primary text-on-primary' : 'bg-surface-high hover:bg-surface-highest',
            )}
          >
            {timeLabel(t)}
          </button>
        ))}
        <input
          type="time"
          aria-label="Exact time"
          value={draft ?? value ?? ''}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          className="h-9 rounded-full bg-surface-high px-3.5 text-[13px] font-bold outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      {repeats && <p className="text-[13px] text-text-muted">Changes this one and later ones.</p>}
      {value && (
        <button type="button" onClick={() => onChange(null)} className="self-start text-[13px] font-bold text-primary">
          Remove the time
        </button>
      )}
    </div>
  )
}

export default TimeEditor
