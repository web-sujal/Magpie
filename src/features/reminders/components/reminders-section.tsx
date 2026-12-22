'use client'

import { useState } from 'react'
import Switch from '@/components/shared/switch'
import { isTime } from '@/domain/dates/time'
import { REMINDER_DEFAULTS, type Daily } from '@/domain/reminders/settings'
import { useAccount } from '@/features/account/hooks/useAccount'
import { useSetting } from '@/features/settings/hooks/useSetting'
import { useReminders } from '../hooks/useReminders'

const PROBLEMS = {
  blocked: 'Notifications are blocked for Magpie. Allow them in your browser’s site settings, then try again.',
  failed: 'That didn’t work this time. Check your connection and try again.',
} as const

const Row = ({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (on: boolean) => void }) => (
  <label className="flex min-h-12 flex-1 items-center gap-3">
    <span className="flex-1">
      <span className="block text-[15px] font-semibold">{label}</span>
      <span className="block text-[13px] text-text-muted">{hint}</span>
    </span>
    <Switch on={on} onChange={onChange} />
  </label>
)

const DailyRow = ({ label, hint, value, onChange }: { label: string; hint: string; value: Daily; onChange: (v: Daily) => void }) => {
  // The field is empty while it is half typed; save only whole times.
  const [draft, setDraft] = useState<string | null>(null)
  const save = () => {
    if (draft !== null && isTime(draft) && draft !== value.at) onChange({ ...value, at: draft })
    setDraft(null)
  }
  return (
    <div>
      <Row label={label} hint={hint} on={value.on} onChange={(on) => onChange({ ...value, on })} />
      {value.on && (
        <input
          type="time"
          aria-label={`${label}, time`}
          value={draft ?? value.at}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          className="mt-1 h-11 rounded-full bg-surface-high px-4 text-[14px] font-bold outline-none focus:ring-2 focus:ring-primary"
        />
      )}
    </div>
  )
}

/** Turning them on is per browser. What comes, and when, follows you everywhere. */
const RemindersSection = () => {
  const account = useAccount()
  const { state, busy, problem, turnOn, turnOff } = useReminders()
  const [tasks, setTasks] = useSetting('remindTasks', REMINDER_DEFAULTS.remindTasks)
  const [morning, setMorning] = useSetting<Daily>('remindMorning', REMINDER_DEFAULTS.remindMorning)
  const [night, setNight] = useSetting<Daily>('remindNight', REMINDER_DEFAULTS.remindNight)

  if (account === undefined || state === undefined) return null
  if (!account)
    return <p className="text-[14.5px] text-text-muted">Sign in above, and Magpie can give you a gentle nudge at the right time.</p>
  if (state === 'unsupported')
    return <p className="text-[14.5px] text-text-muted">This browser can’t show reminders. Try Magpie in Chrome, or install it first.</p>

  const trouble = problem ?? (state === 'blocked' ? 'blocked' : null)
  return (
    <div className="flex flex-col gap-3">
      {state !== 'on' && (
        <>
          <p className="text-[14.5px] text-text-muted">A quiet nudge when it’s time, even when Magpie is closed.</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void turnOn()}
            className="h-11 self-start rounded-[22px] bg-primary px-5 text-[14px] font-bold text-on-primary transition-morph active:rounded-[14px] disabled:opacity-50"
          >
            {busy ? 'Turning on…' : 'Turn on reminders here'}
          </button>
        </>
      )}
      {trouble && (
        <p role="alert" className="text-[13.5px] font-semibold text-primary">
          {PROBLEMS[trouble]}
        </p>
      )}
      {state === 'on' && (
        <>
          <Row label="Tasks with a time" hint="“Call the bank tomorrow 5pm” nudges you at 5pm." on={tasks} onChange={setTasks} />
          <DailyRow label="Good morning" hint="How your day looks." value={morning} onChange={setMorning} />
          <DailyRow label="End of the day" hint="A moment to shape tomorrow." value={night} onChange={setNight} />
          <button
            type="button"
            disabled={busy}
            onClick={() => void turnOff()}
            className="h-11 self-start rounded-[22px] bg-surface-high px-5 text-[14px] font-bold transition-morph hover:bg-surface-highest active:rounded-[14px] disabled:opacity-50"
          >
            Turn off on this device
          </button>
          <p className="text-[13px] text-text-muted">Each phone or laptop is turned on separately. The times are the same everywhere.</p>
        </>
      )}
    </div>
  )
}

export default RemindersSection
