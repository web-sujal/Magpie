'use client'

import { CalendarToday, ListTodo, Sun, Tomorrow, X } from '@/components/icons'
import { useEffect } from 'react'
import Calendar from '@/components/shared/calendar'
import { addDays, maxDay, startOfWeek, type Day } from '@/domain/dates/dates'
import type { Place } from '@/data/commands/queries'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI, type Selection } from '@/features/shell/store'
import { useSomedayActions } from '@/features/someday/hooks/useSomedayActions'
import { useMoveTo } from '@/features/tasks/hooks/useMoveTo'
import { useBackLayer } from '../hooks/useBackLayer'
import { useSheetDrag } from '../hooks/useSheetDrag'
import { useSomedayIndex } from '../hooks/useSomedayIndex'
import SheetGrip from './sheet-grip'

/** Where the selected task should go: the days people pick most, any other day, or a Someday list. */
const MoveSheet = ({ selection, onClose }: { selection: Selection; onClose: () => void }) => {
  const today = useToday()
  const moveTo = useMoveTo()
  const tabs = useSomedayIndex()
  const set = useUI((s) => s.set)
  const { ensureFirst } = useSomedayActions()
  useBackLayer(true, onClose)
  const sheet = useSheetDrag(true, onClose)
  // A new phone that never opened Someday still has a list to move to.
  useEffect(() => ensureFirst(), [ensureFirst])

  const here = 'day' in selection.place ? selection.place.day : null
  const list = 'day' in selection.place ? null : selection.place.listId
  const pick = (place: Place, name?: string) => {
    set({ commandOpen: false })
    void moveTo(place, name)
  }
  const soon: [string, Day, typeof Sun][] = [
    ['Today', today, Sun],
    ['Tomorrow', addDays(today, 1), Tomorrow],
    ['Next week', addDays(startOfWeek(today), 7), CalendarToday],
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade flex-col justify-end bg-scrim backdrop-blur-[5px]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={sheet}
        data-sheet
        role="dialog"
        aria-label="Move to"
        className="relative flex max-h-[88dvh] animate-sheet flex-col rounded-t-dialog bg-surface-low shadow-2xl"
      >
        <SheetGrip />
        <header className="flex items-center pt-4 pr-3 pb-2 pl-6">
          <h1 className="flex-1 font-display text-[22px] font-extrabold tracking-tight">Move to</h1>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-12 place-items-center rounded-full active:bg-surface-high"
          >
            <X className="size-5" />
          </button>
        </header>
        <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-3 gap-1.5">
            {soon.map(([label, day, Icon]) => (
              <button
                key={label}
                type="button"
                disabled={day === here}
                onClick={() => pick({ day })}
                className="flex h-16 flex-col items-center justify-center gap-1 rounded-[22px] bg-secondary-container text-[13px] font-bold text-on-secondary-container transition-morph active:rounded-[14px] disabled:opacity-40"
              >
                <Icon className="size-5" /> {label}
              </button>
            ))}
          </div>
          {/* One row that scrolls sideways, so many lists never push the calendar away. */}
          <section>
            <h2 className="px-2 pb-2 text-[12px] font-bold tracking-[0.12em] text-text-muted uppercase">Someday</h2>
            <div className="-mx-4 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-4">
              {tabs
                ?.flatMap((tab) => tab.lists)
                .map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    disabled={l.id === list}
                    onClick={() => pick({ listId: l.id }, l.name)}
                    className="flex h-12 max-w-[70vw] shrink-0 items-center gap-2 rounded-[22px] bg-surface-high px-4 text-[14px] font-bold transition-morph active:rounded-[14px] disabled:opacity-40"
                  >
                    <ListTodo className="size-5 shrink-0 text-text-muted" /> <span className="truncate">{l.name}</span>
                  </button>
                ))}
            </div>
          </section>
          <Calendar value={maxDay(here ?? today, today)} today={today} min={today} onPick={(day) => pick({ day })} />
        </div>
      </div>
    </div>
  )
}

export default MoveSheet
