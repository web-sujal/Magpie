'use client'

import { ArrowUp, CalendarDays, ListTodo, X } from '@/components/icons'
import { useState } from 'react'
import { addDays, dayName } from '@/domain/dates/dates'
import { timeLabel } from '@/domain/dates/time'
import { describeRule } from '@/domain/repeat/rule'
import { LIMITS } from '@/domain/tasks/types'
import type { Place } from '@/data/commands/queries'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { HalfChoice } from '@/features/tasks/components/typed-hint'
import TypedInput from '@/features/tasks/components/typed-input'
import { useTyped } from '@/features/tasks/hooks/useTyped'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import { useBackLayer } from '../hooks/useBackLayer'
import { useSheetDrag } from '../hooks/useSheetDrag'
import { useSomedayIndex } from '../hooks/useSomedayIndex'
import SheetGrip from './sheet-grip'

/** Sits on top of the keyboard, set to the day or list you are on. Stays open for the next one. */
const Composer = () => {
  const place = useUI((s) => s.adding)
  return place ? <Sheet key={'day' in place ? place.day : place.listId} initial={place} /> : null
}

const Sheet = ({ initial }: { initial: Place }) => {
  const set = useUI((s) => s.set)
  const today = useToday()
  const actions = useTaskActions()
  const index = useSomedayIndex()
  const [place, setPlace] = useState<Place>(initial)
  const typed = useTyped('day' in place ? place.day : null)
  const [picking, setPicking] = useState(false)
  const close = () => set({ adding: null })
  useBackLayer(true, close)
  const sheet = useSheetDrag(true, close)

  const lists = index?.flatMap((t) => t.lists) ?? []
  // A typed date wins over the chosen place, and the chip shows it.
  const day = typed.parsed?.day ?? null
  const where = day
    ? dayName(day, today)
    : 'day' in place
      ? dayName(place.day, today)
      : (lists.find((l) => l.id === place.listId)?.name ?? 'Someday')
  const label = typed.parsed?.time ? `${where}, ${timeLabel(typed.parsed.time)}` : where
  const submit = () => {
    if (!typed.value.trim()) return
    void actions.add(place, typed.value, typed.dismissed)
    typed.set('')
  }
  const days = [...new Set([today, addDays(today, 1), ...('day' in initial ? [initial.day] : [])])]

  return (
    <div
      className="fixed inset-0 z-40 flex animate-fade flex-col justify-end bg-scrim backdrop-blur-[5px]"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={sheet}
        data-sheet
        role="dialog"
        aria-label="New task"
        className="relative animate-rise rounded-t-dialog bg-surface-low px-4 pt-5 pb-[max(12px,env(safe-area-inset-bottom))] shadow-2xl"
      >
        <SheetGrip />
        {picking && (
          <div className="mb-3 flex max-h-[40dvh] flex-col gap-1 overflow-y-auto">
            {days.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setPlace({ day: d })
                  setPicking(false)
                }}
                className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold active:bg-surface-high"
              >
                <CalendarDays className="size-5 text-text-muted" /> {dayName(d, today)}
              </button>
            ))}
            {lists.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setPlace({ listId: l.id })
                  setPicking(false)
                }}
                className="flex h-12 items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-semibold active:bg-surface-high"
              >
                <ListTodo className="size-5 text-text-muted" /> {l.name}
              </button>
            ))}
          </div>
        )}
        <div className="mb-2 flex items-center gap-2">
          <button
            type="button"
            aria-label={`Adding to ${label}. Change`}
            aria-expanded={picking}
            onClick={() => setPicking(!picking)}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary-container px-3.5 text-[13px] font-bold text-on-secondary-container"
          >
            {day || 'day' in place ? <CalendarDays className="size-4" /> : <ListTodo className="size-4" />}
            {label}
          </button>
          {typed.parsed?.repeat && (
            <span className="truncate rounded-full bg-tertiary-container px-3 py-1.5 text-[12.5px] font-bold text-on-tertiary-container">
              {describeRule(typed.parsed.repeat.rule, typed.parsed.day ?? undefined)}
            </span>
          )}
          <HalfChoice typed={typed} className="h-9 px-3.5 text-[13px]" />
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-full active:bg-surface-high"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-13 min-w-0 flex-1 rounded-full bg-surface-high">
            <TypedInput
              typed={typed}
              autoFocus
              enterKeyHint="send"
              aria-label="Task"
              placeholder="What needs doing?"
              maxLength={LIMITS.taskText}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
                if (e.key === 'Escape') close()
              }}
              className="px-5 text-[16px] font-medium"
            />
          </span>
          <button
            type="button"
            aria-label="Add"
            onClick={submit}
            disabled={!typed.value.trim()}
            className={cn(
              'grid size-13 place-items-center rounded-full bg-primary text-on-primary transition-opacity',
              !typed.value.trim() && 'opacity-40',
            )}
          >
            <ArrowUp className="size-6" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default Composer
