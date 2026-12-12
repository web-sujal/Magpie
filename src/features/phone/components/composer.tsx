'use client'

import { ArrowUp, CalendarDays, ListTodo, X } from '@/components/icons'
import { useState } from 'react'
import { addDays, parts, weekdayOf, type Day } from '@/domain/dates/dates'
import { parseRepeat } from '@/domain/repeat/parse'
import { LIMITS } from '@/domain/tasks/types'
import type { Place } from '@/data/commands/queries'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import { useBackLayer } from '../hooks/useBackLayer'
import { useSomedayIndex } from '../hooks/useSomedayIndex'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayName = (d: Day, today: Day) =>
  d === today
    ? 'Today'
    : d === addDays(today, 1)
      ? 'Tomorrow'
      : `${weekdayOf(d)[0].toUpperCase()}${weekdayOf(d).slice(1)} ${parts(d).date} ${MONTHS[parts(d).month - 1]}`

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
  const [text, setText] = useState('')
  const [picking, setPicking] = useState(false)
  const close = () => set({ adding: null })
  useBackLayer(true, close)

  const lists = index?.flatMap((t) => t.lists) ?? []
  const label = 'day' in place ? dayName(place.day, today) : (lists.find((l) => l.id === place.listId)?.name ?? 'Someday')
  const repeat = 'day' in place ? parseRepeat(text) : null
  const submit = () => {
    if (!text.trim()) return
    void actions.add(place, text)
    setText('')
  }
  const days = [...new Set([today, addDays(today, 1), ...('day' in initial ? [initial.day] : [])])]

  return (
    <div
      className="fixed inset-0 z-40 flex animate-fade flex-col justify-end bg-bg/30 backdrop-blur-[2px]"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-label="New task"
        className="animate-rise rounded-t-dialog bg-surface-low px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-2xl"
      >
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
            className="flex h-9 items-center gap-1.5 rounded-full bg-secondary-container px-3.5 text-[13px] font-bold text-on-secondary-container"
          >
            {'day' in place ? <CalendarDays className="size-4" /> : <ListTodo className="size-4" />}
            {label}
          </button>
          {repeat && (
            <span className="rounded-full bg-tertiary-container px-3 py-1.5 text-[12.5px] font-bold text-on-tertiary-container">
              Repeats
            </span>
          )}
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="ml-auto grid size-11 place-items-center rounded-full active:bg-surface-high"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            autoFocus
            enterKeyHint="send"
            aria-label="Task"
            placeholder="What needs doing?"
            value={text}
            maxLength={LIMITS.taskText}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
              if (e.key === 'Escape') close()
            }}
            className="h-13 min-w-0 flex-1 rounded-full bg-surface-high px-5 text-[16px] font-medium outline-none"
          />
          <button
            type="button"
            aria-label="Add"
            onClick={submit}
            disabled={!text.trim()}
            className={cn(
              'grid size-13 place-items-center rounded-full bg-primary text-on-primary transition-opacity',
              !text.trim() && 'opacity-40',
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
