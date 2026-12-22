'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import { Clock } from '@/components/icons'
import { isTime, timeLabel, type Time } from '@/domain/dates/time'
import { cn } from '@/lib/cn'

// Loaded when first opened, so the phone never downloads it.
const TimeWheel = dynamic(() => import('@/components/vendor/time-wheel'), {
  ssr: false,
  loading: () => <div className="h-48 w-63 rounded-[24px] bg-surface-high" />,
})

type Props = {
  value: Time | null
  label: string
  /** The phone has a good clock of its own; tablets and desktops get the wheel. */
  native: boolean
  onChange: (time: Time) => void
  className?: string
}

/** Any exact time. Place it in a wrapping flex row: the wheel opens on a line of its own. */
const TimeField = ({ native, ...props }: Props) => (native ? <NativeTime {...props} /> : <WheelTime {...props} />)

const NativeTime = ({ value, label, onChange, className }: Omit<Props, 'native'>) => {
  // The field is empty while it is half typed; save only whole times.
  const [draft, setDraft] = useState<string | null>(null)
  const save = () => {
    if (draft !== null && isTime(draft) && draft !== value) onChange(draft)
    setDraft(null)
  }
  return (
    <input
      type="time"
      aria-label={label}
      value={draft ?? value ?? ''}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => e.key === 'Enter' && save()}
      className={cn('rounded-full bg-surface-high px-4 font-bold outline-none focus:ring-2 focus:ring-primary', className)}
    />
  )
}

const WheelTime = ({ value, label, onChange, className }: Omit<Props, 'native'>) => {
  // Null while closed. Saved only with the button, so spinning past a time never sets it.
  const [draft, setDraft] = useState<Time | null>(null)
  const save = () => {
    if (draft && draft !== value) onChange(draft)
    setDraft(null)
  }
  return (
    <>
      <button
        type="button"
        aria-label={value ? `${label}, ${timeLabel(value)}` : label}
        aria-expanded={draft !== null}
        onClick={() => setDraft(draft ? null : (value ?? '09:00'))}
        className={cn(
          'flex items-center gap-2 rounded-full px-4 font-bold',
          draft ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-high hover:bg-surface-highest',
          className,
        )}
      >
        <Clock className="size-4.5" /> {value ? timeLabel(value) : 'Other'}
      </button>
      {draft && (
        <div
          className="flex basis-full animate-rise flex-wrap items-end gap-3 pt-1.5"
          // The arrows turn the wheel here; elsewhere they move between tasks.
          onKeyDown={(e) => {
            if (e.key === 'Escape') return
            e.stopPropagation()
            if (e.key === 'Enter' && (e.target as HTMLElement).role === 'spinbutton') save()
          }}
        >
          <TimeWheel
            value={draft}
            onChange={setDraft}
            ariaLabel={label}
            rowHeight={36}
            fontSize={20}
            surfaceColor="var(--surface-high)"
            selectionColor="var(--bg)"
            inkColor="var(--text)"
          />
          <button
            type="button"
            onClick={save}
            className="h-11 rounded-[22px] bg-primary px-5 text-[14px] font-bold text-on-primary tabular-nums transition-morph active:rounded-[14px]"
          >
            Set {timeLabel(draft)}
          </button>
        </div>
      )}
    </>
  )
}

export default TimeField
