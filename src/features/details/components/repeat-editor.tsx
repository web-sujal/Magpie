'use client'

import { Minus, Plus } from '@/components/icons'
import { parts, WEEKDAYS, weekdayOf, type Day, type Weekday } from '@/domain/dates/dates'
import { describeRule, nextDates, type Freq, type RepeatRule } from '@/domain/repeat/rule'
import type { Series } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'

const FREQS: { key: Freq; label: string }[] = [
  { key: 'day', label: 'Daily' },
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
  { key: 'year', label: 'Yearly' },
]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SHORT: Record<Weekday, string> = { mon: 'M', tue: 'T', wed: 'W', thu: 'T', fri: 'F', sat: 'S', sun: 'S' }

export const repeatLabel = (series: Series | null) => (series ? describeRule(series.rule, series.starts_on) : 'Never')

type Props = { series: Series | null; day: Day | null; onChange: (rule: RepeatRule | null) => void }

/** Daily, weekly (any days), monthly or yearly, with an interval. Shows the next three dates. */
const RepeatEditor = ({ series, day, onChange }: Props) => {
  if (!day) return <p className="text-[13.5px] text-text-muted">Put it on a day to make it repeat.</p>
  const rule: RepeatRule | null = series?.rule ?? null
  const set = (patch: Partial<RepeatRule>) => onChange({ freq: 'week', interval: 1, ...rule, ...patch })
  // A weekly rule without days repeats on its start day; show that as picked.
  const weekdays = rule?.weekdays?.length ? rule.weekdays : [weekdayOf(series?.starts_on ?? day)]
  const next = series ? nextDates(series, day, 3) : []

  return (
    <div className="flex flex-col gap-3">
      <div className="choices flex flex-wrap gap-1" role="group" aria-label="How often">
        {FREQS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={rule?.freq === f.key}
            onClick={() => set({ freq: f.key, weekdays: f.key === 'week' ? rule?.weekdays : undefined })}
            className={cn(
              'h-9 rounded-full px-3.5 text-[13px] font-bold',
              rule?.freq === f.key ? 'bg-primary text-on-primary' : 'bg-surface-high hover:bg-surface-highest',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {rule && (
        <div className="flex items-center gap-2 text-[14px] font-semibold">
          Every
          <button
            type="button"
            aria-label="Less often"
            data-pick
            onClick={() => set({ interval: Math.max(1, rule.interval - 1) })}
            className="grid size-8 place-items-center rounded-full bg-surface-high phone:size-12"
          >
            <Minus className="size-4" />
          </button>
          <span className="w-6 text-center tabular-nums">{rule.interval}</span>
          <button
            type="button"
            aria-label="More apart"
            data-pick
            onClick={() => set({ interval: Math.min(99, rule.interval + 1) })}
            className="grid size-8 place-items-center rounded-full bg-surface-high phone:size-12"
          >
            <Plus className="size-4" />
          </button>
          {rule.freq}
          {rule.interval > 1 ? 's' : ''}
        </div>
      )}

      {rule?.freq === 'week' && (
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
