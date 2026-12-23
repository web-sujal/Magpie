'use client'

import { ArrowUp, CalendarDays, ChevronDown, ListTodo } from '@/components/icons'
import { useRef, useState } from 'react'
import { dayName } from '@/domain/dates/dates'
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
  const [place, setPlace] = useState<Place>(initial)
  const typed = useTyped('day' in place ? place.day : null)
  const [picking, setPicking] = useState(false)
  const field = useRef<HTMLInputElement>(null)

  const lists = index?.flatMap((t) => t.lists) ?? []
  // A typed date wins over the chosen place, and the chip shows it.
  const day = typed.parsed?.day ?? null
  const where = day
    ? dayName(day, today)
    : 'day' in place
      ? dayName(place.day, today)
      : (lists.find((l) => l.id === place.listId)?.name ?? 'Someday')
  const label = typed.parsed?.time ? `${where}, ${timeLabel(typed.parsed.time)}` : where
  const empty = !typed.value.trim()
  const submit = () => {
    if (empty) return
    void actions.add(place, typed.value, typed.dismissed)
    typed.set('')
  }

  return (
    <BottomSheet label="New task" onClose={() => set({ adding: null })} clear>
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
      <div className="mb-2.5 flex shrink-0 items-center gap-1.5 px-4">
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
      </div>
      <div className="flex shrink-0 items-center gap-2 px-4">
        <span className="flex h-14 min-w-0 flex-1 rounded-[28px] bg-surface-high">
          <TypedInput
            ref={field}
            typed={typed}
            autoFocus
            enterKeyHint="send"
            aria-label="Task"
            placeholder="What needs doing?"
            maxLength={LIMITS.taskText}
            onFocus={() => setPicking(false)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            className="px-5 text-[17px] font-medium"
          />
        </span>
        <button
          type="button"
          aria-label="Add"
          // The field keeps its focus, so the keyboard stays for the next one.
          onMouseDown={(e) => e.preventDefault()}
          onClick={submit}
          disabled={empty}
          className="grid size-14 shrink-0 place-items-center rounded-[20px] bg-primary text-on-primary transition-morph active:scale-[0.94] active:rounded-[28px] disabled:bg-surface-high disabled:text-text-muted"
        >
          <ArrowUp className="size-6" />
        </button>
      </div>
    </BottomSheet>
  )
}

export default Composer
