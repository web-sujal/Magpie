'use client'

import type { ReactNode } from 'react'
import { Minus, Plus } from '@/components/icons'
import { parts, WEEKDAYS, weekdayOf, type Day, type Weekday } from '@/domain/dates/dates'
import { describeRule, nextDates, type Freq, type RepeatRule } from '@/domain/repeat/rule'
import type { Series } from '@/domain/tasks/types'
import type { JellyItem } from '@/components/react-bits/jelly-radio'
import { cn } from '@/lib/cn'
import ChoiceChips, { PLAIN } from './choice-chips'

const FREQS: (JellyItem & { value: Freq })[] = [
  { ...PLAIN, value: 'day', label: 'Daily' },
  { ...PLAIN, value: 'week', label: 'Weekly' },
  { ...PLAIN, value: 'month', label: 'Monthly' },
  { ...PLAIN, value: 'year', label: 'Yearly' },
]
const WHICH: JellyItem[] = [
  { ...PLAIN, value: 'set', label: 'Set days' },
  { ...PLAIN, value: 'any', label: 'Any day' },
]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SHORT: Record<Weekday, string> = { mon: 'M', tue: 'T', wed: 'W', thu: 'T', fri: 'F', sat: 'S', sun: 'S' }

export const repeatLabel = (series: Series | null) => (series ? describeRule(series.rule, series.starts_on) : 'Never')

type Props = { series: Series | null; day: Day | null; onChange: (rule: RepeatRule | null) => void }

type StepperProps = {
  value: number
  max: number
  less: string
  more: string
  onChange: (value: number) => void
  before?: string
  children: ReactNode
}

/** "Every − 2 + weeks", "− 2 + times a week". */
const Stepper = ({ value, max, less, more, onChange, before, children }: StepperProps) => {
  const button = 'grid size-8 place-items-center rounded-full bg-surface-high phone:size-12'
  return (
    <div className="flex items-center gap-2 text-[14px] font-semibold">
      {before}
      <button type="button" aria-label={less} data-pick onClick={() => onChange(Math.max(1, value - 1))} className={button}>
        <Minus className="size-4" />
      </button>
      <span className="w-6 text-center tabular-nums">{value}</span>
      <button type="button" aria-label={more} data-pick onClick={() => onChange(Math.min(max, value + 1))} className={button}>
        <Plus className="size-4" />
      </button>
      <span>{children}</span>
    </div>
  )
}

/** Daily, weekly (set days, or a number of times on any day), monthly or yearly. Shows the next three dates. */
const RepeatEditor = ({ series, day, onChange }: Props) => {
  if (!day) return <p className="text-[13.5px] text-text-muted">Put it on a day to make it repeat.</p>
  const rule: RepeatRule | null = series?.rule ?? null
  const set = (patch: Partial<RepeatRule>) => onChange({ freq: 'week', interval: 1, ...rule, ...patch })
  // A weekly rule without days repeats on its start day; show that as picked.
  const weekdays = rule?.weekdays?.length ? rule.weekdays : [weekdayOf(series?.starts_on ?? day)]
  const next = series && !rule?.times ? nextDates(series, day, 3) : []

  return (
    <div className="flex flex-col gap-3">
      <ChoiceChips
        label="How often"
        items={FREQS}
        value={rule?.freq ?? null}
        onChange={(freq) => set({ freq: freq as Freq, ...(freq === 'week' ? {} : { weekdays: undefined, times: undefined }) })}
      />

      {rule?.freq === 'week' && (
        <ChoiceChips
          label="Which days"
          items={WHICH}
          value={rule.times ? 'any' : 'set'}
          onChange={(which) => set({ interval: 1, weekdays: undefined, times: which === 'any' ? weekdays.length : undefined })}
        />
      )}

      {rule &&
        (rule.times ? (
          <Stepper value={rule.times} max={7} less="Fewer times" more="More times" onChange={(times) => set({ times })}>
            {rule.times > 1 ? 'times' : 'time'} a week
          </Stepper>
        ) : (
          <Stepper
            value={rule.interval}
            max={99}
            less="Less often"
            more="More apart"
            onChange={(interval) => set({ interval })}
            before="Every"
          >
            {rule.freq}
            {rule.interval > 1 ? 's' : ''}
          </Stepper>
        ))}

      {rule?.freq === 'week' && !rule.times && (
        <div className="choices flex gap-1" role="group" aria-label="Weekdays">
          {WEEKDAYS.map((w) => {
            const on = weekdays.includes(w)
            return (
              <button
                key={w}
                type="button"
                aria-label={w}
                aria-pressed={on}
                onClick={() => {
                  const nextDays = on ? weekdays.filter((d) => d !== w) : [...weekdays, w]
                  set({ weekdays: nextDays.length ? WEEKDAYS.filter((d) => nextDays.includes(d)) : undefined })
                }}
                className={cn(
                  'grid size-9 place-items-center rounded-full text-[13px] font-bold',
                  on ? 'bg-secondary text-on-secondary' : 'bg-surface-high',
                )}
              >
                {SHORT[w]}
              </button>
            )
          })}
        </div>
      )}

      {next.length > 0 && (
        <div className="rounded-2xl bg-tertiary-container px-4 py-3 text-on-tertiary-container">
          <p className="text-[11.5px] font-bold tracking-[0.12em] uppercase opacity-80">Next</p>
          <p className="mt-1 text-[14px] font-semibold">{next.map((d) => `${parts(d).date} ${MONTHS[parts(d).month - 1]}`).join(' · ')}</p>
        </div>
      )}

      {rule && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="self-start text-[13px] font-bold text-primary phone:-my-1 phone:min-h-12 phone:text-[14px]"
        >
          Stop repeating
        </button>
      )}
    </div>
  )
}

export default RepeatEditor
