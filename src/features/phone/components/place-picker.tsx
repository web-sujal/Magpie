'use client'

import { CalendarToday, ListTodo, Sun, Tomorrow } from '@/components/icons'
import { useEffect } from 'react'
import Calendar from '@/components/shared/calendar'
import { addDays, maxDay, startOfWeek, type Day } from '@/domain/dates/dates'
import type { Place } from '@/data/commands/queries'
import { useToday } from '@/features/shell/hooks/useToday'
import { useSomedayActions } from '@/features/someday/hooks/useSomedayActions'
import { useSomedayIndex } from '../hooks/useSomedayIndex'

type Props = { here: Place; onPick: (place: Place, listName?: string) => void }

/** Where a task goes: the days people pick most, a Someday list, or any other day. For moving and for adding. */
const PlacePicker = ({ here, onPick }: Props) => {
  const today = useToday()
  const tabs = useSomedayIndex()
  const { ensureFirst } = useSomedayActions()
  // A new phone that never opened Someday still has a list to pick.
  useEffect(() => ensureFirst(), [ensureFirst])

  const day = 'day' in here ? here.day : null
  const list = 'day' in here ? null : here.listId
  const soon: [string, Day, typeof Sun][] = [
    ['Today', today, Sun],
    ['Tomorrow', addDays(today, 1), Tomorrow],
    ['Next week', addDays(startOfWeek(today), 7), CalendarToday],
  ]

  return (
    <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-4 pb-1">
      <div className="grid grid-cols-3 gap-0.5">
        {soon.map(([label, d, Icon]) => (
          <button
            key={label}
            type="button"
            data-pick
            disabled={d === day}
            onClick={() => onPick({ day: d })}
            className="flex h-18 flex-col items-center justify-center gap-1 rounded-[6px] bg-secondary-container text-[14px] font-bold text-on-secondary-container transition-morph first:rounded-l-[24px] last:rounded-r-[24px] active:rounded-[14px] disabled:opacity-40"
          >
            <Icon className="size-6" /> {label}
          </button>
        ))}
      </div>
      {/* One row that scrolls sideways, so many lists never push the calendar away. */}
      <section>
        <h2 className="px-2 pb-2 font-display text-[16px] font-extrabold">Someday</h2>
        <div className="-mx-4 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-4">
          {tabs
            ?.flatMap((tab) => tab.lists)
            .map((l) => (
              <button
                key={l.id}
                type="button"
                data-pick
                disabled={l.id === list}
                onClick={() => onPick({ listId: l.id }, l.name)}
                className="flex h-12 max-w-[70vw] shrink-0 items-center gap-2 rounded-[24px] bg-surface-high px-4 text-[14px] font-bold transition-morph active:rounded-[14px] disabled:opacity-40"
              >
                <ListTodo className="size-5 shrink-0 text-text-muted" /> <span className="truncate">{l.name}</span>
              </button>
            ))}
        </div>
      </section>
      <Calendar value={maxDay(day ?? today, today)} today={today} min={today} onPick={(d) => onPick({ day: d })} />
    </div>
  )
}

export default PlacePicker
