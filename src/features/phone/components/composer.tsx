'use client'

import { ArrowUp, CalendarDays, ChevronDown, ListTodo } from '@/components/icons'
import { useRef, useState } from 'react'
import { dayName } from '@/domain/dates/dates'
import { timeLabel } from '@/domain/dates/time'
import { describeRule } from '@/domain/repeat/rule'
import type { Place } from '@/data/commands/queries'
import { useToday } from '@/features/shell/hooks/useToday'
import { useBoardStore } from '@/features/keyboard/hooks/useBoard'
import { useUI } from '@/features/shell/store'
import { HalfChoice, LinesChoice } from '@/features/tasks/components/typed-hint'
import TypedArea from '@/features/tasks/components/typed-area'
import { placeKey } from '@/features/tasks/hooks/drop'
import { useTyped } from '@/features/tasks/hooks/useTyped'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import { useSomedayIndex } from '../hooks/useSomedayIndex'
import BottomSheet from './bottom-sheet'
import PlacePicker from './place-picker'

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
  const below = useUI((s) => s.below)
  const [place, setPlace] = useState<Place>(initial)
  const typed = useTyped('day' in place ? place.day : null)
  const [picking, setPicking] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)

  const lists = index?.flatMap((t) => t.lists) ?? []
  // A typed date wins over the chosen place, and the chip shows it.
  const day = typed.parsed?.day ?? null
  const where = day
    ? dayName(day, today)
    : 'day' in place
      ? dayName(place.day, today)
      : (lists.find((l) => l.id === place.listId)?.name ?? 'Someday')
  /** Still where it was opened: below a task, until another day or list is picked or typed. */
  const under = place === initial && !day ? below : null
  const above = useBoardStore((s) => {
    const items = under ? s.columns[placeKey(under.place)]?.items : undefined
    return under?.trail.map((key) => items?.find((i) => i.key === key)?.text).findLast(Boolean)
  })
  const label = under && above ? `Below ${above}` : typed.parsed?.time ? `${where}, ${timeLabel(typed.parsed.time)}` : where
  const empty = !typed.value.trim()
  const submit = () => {
    if (empty) return
    void actions.add(place, typed.toAdd, typed.dismissed, place === initial ? below : null)
    typed.set('')
  }

  return (
    <BottomSheet label="New task" onClose={() => set({ adding: null, below: null })} clear>
      {picking && (
        <div className="mb-3 flex min-h-0 animate-rise flex-col">
          <PlacePicker
            here={place}
            onPick={(next) => {
              setPlace(next)
              setPicking(false)
              // Straight back to typing, keyboard and all.
              field.current?.focus()
            }}
          />
        </div>
      )}
      <div className="mb-2.5 flex shrink-0 flex-wrap items-center gap-1.5 px-4">
        <button
          type="button"
          aria-label={`Adding to ${label}. Change`}
          aria-expanded={picking}
          onClick={() => {
            // The keyboard makes room for the picker.
            field.current?.blur()
            setPicking(!picking)
          }}
          className="flex h-12 min-w-0 shrink-0 items-center gap-2 rounded-[24px] bg-secondary-container pr-3 pl-4 text-[14px] font-bold text-on-secondary-container transition-morph active:rounded-[14px]"
        >
          {day || 'day' in place ? <CalendarDays className="size-5" /> : <ListTodo className="size-5" />}
          <span className="max-w-[44vw] truncate">{label}</span>
          <ChevronDown className={cn('size-4 transition-transform', !picking && 'rotate-180')} />
        </button>
        {typed.parsed?.repeat && (
          <span className="truncate rounded-full bg-tertiary-container px-3.5 py-2 text-[13px] font-bold text-on-tertiary-container">
            {describeRule(typed.parsed.repeat.rule, typed.parsed.day ?? undefined)}
          </span>
        )}
        <HalfChoice typed={typed} className="h-12 px-4 text-[14px]" />
        {typed.lines && (
          <span className="flex animate-pop rounded-full bg-tertiary-container p-1">
            <LinesChoice typed={typed} className="h-10 px-3.5 text-[14px]" />
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-end gap-2 px-4">
        <span className="flex min-h-14 min-w-0 flex-1 rounded-[28px] bg-surface-high px-5 py-4">
          <TypedArea
            ref={field}
            typed={typed}
            autoFocus
            enterKeyHint="enter"
            aria-label="Task"
            placeholder="What needs doing?"
            onFocus={() => setPicking(false)}
            onKeyDown={(e) => {
              // On a touch keyboard Enter is a new line, and the button adds. With real keys it adds, like everywhere else.
              if (e.key !== 'Enter' || e.shiftKey || (!e.ctrlKey && matchMedia('(hover: none)').matches)) return
              e.preventDefault()
              submit()
            }}
            className="text-[17px] leading-6 font-medium"
          />
        </span>
        <button
          type="button"
          aria-label={typed.lines ? undefined : 'Add'}
          // The field keeps its focus, so the keyboard stays for the next one.
          onMouseDown={(e) => e.preventDefault()}
          onClick={submit}
          disabled={empty}
          className="grid h-14 min-w-14 shrink-0 place-items-center rounded-[20px] bg-primary text-[15px] font-bold text-on-primary transition-morph active:scale-[0.94] active:rounded-[28px] disabled:bg-surface-high disabled:text-text-muted"
        >
          {typed.lines ? (
            <span className="px-3.5 whitespace-nowrap">Add {typed.lines.split ? typed.lines.count : 1}</span>
          ) : (
            <ArrowUp className="size-6" />
          )}
        </button>
      </div>
    </BottomSheet>
  )
}

export default Composer
