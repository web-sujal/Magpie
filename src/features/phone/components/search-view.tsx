'use client'

import { Check, ChevronLeft, Search } from '@/components/icons'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { dayName } from '@/domain/dates/dates'
import type { Found } from '@/domain/tasks/search'
import { LIMITS } from '@/domain/tasks/types'
import { useSearch } from '@/features/command-menu/hooks/useSearch'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'
import { afterLayers, useBackLayer } from '../hooks/useBackLayer'

/** Every task, on any day or list. Only finding: the command menu's commands belong to a keyboard. */
const SearchView = ({ onClose }: { onClose: () => void }) => {
  const [query, setQuery] = useState('')
  const today = useToday()
  const router = useRouter()
  const set = useUI((s) => s.set)
  const results = useSearch(query)
  const field = useRef<HTMLInputElement>(null)
  useBackLayer(true, onClose)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const listName = (id: string | null) => results?.destinations.find((l) => l.id === id)?.name ?? 'Someday'

  const open = (t: Found) => {
    const place = t.scheduled_on ? { day: t.scheduled_on } : { listId: t.list_id! }
    const selection = { key: t.id, ref: t.id, place }
    onClose()
    if (t.scheduled_on) set({ start: t.scheduled_on === today ? null : t.scheduled_on, found: selection })
    else set({ phoneList: t.list_id, found: selection })
    const page = t.scheduled_on ? '/' : '/someday'
    if (location.pathname !== page) afterLayers(() => router.push(page))
  }

  const asked = query.trim() !== ''
  const found = asked ? results?.found : []
  return (
    <div role="dialog" aria-modal="true" aria-label="Search" data-sheet className="fixed inset-0 z-50 flex animate-rise flex-col bg-bg">
      <div className="flex shrink-0 items-center gap-1 px-2 pt-[max(10px,env(safe-area-inset-top))] pb-2">
        <button type="button" aria-label="Back" onClick={onClose} className="grid size-12 shrink-0 place-items-center rounded-full">
          <ChevronLeft className="size-6" />
        </button>
        <input
          ref={field}
          autoFocus
          type="search"
          enterKeyHint="search"
          aria-label="Search tasks"
          placeholder="Find a task"
          value={query}
          maxLength={LIMITS.taskText}
          onChange={(e) => setQuery(e.target.value)}
          // The results are already here; the keyboard makes room for them.
          onKeyDown={(e) => e.key === 'Enter' && field.current?.blur()}
          className="mr-2 h-14 min-w-0 flex-1 rounded-[28px] bg-surface-high px-5 text-[17px] font-medium outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2.5 pt-1 pb-10">
        {found?.map((t) => (
          <li key={t.id} className="group">
            <button
              type="button"
              data-pick
              onClick={() => open(t)}
              className="flex min-h-16 w-full items-center gap-3.5 rounded-[6px] bg-surface-low px-4 py-2.5 text-left transition-morph group-first:rounded-t-list group-last:rounded-b-list active:rounded-[22px]"
            >
              <span className="min-w-0 flex-1">
                <span className={cn('line-clamp-2 text-[16px] leading-snug font-medium', t.done && 'text-text-muted line-through')}>
                  {t.text}
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-semibold text-text-muted">
                  {t.scheduled_on ? dayName(t.scheduled_on, today) : listName(t.list_id)}
                  {t.snippet && ` · ${t.snippet}`}
                </span>
              </span>
              {t.done && <Check aria-label="Done" className="size-5 text-text-muted" />}
            </button>
          </li>
        ))}
      </ul>
      {asked && found?.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-36 flex flex-col items-center gap-3 px-8 text-center">
          <span
            aria-hidden
            className="grid size-19 place-items-center rounded-[62%_38%_46%_54%/55%_55%_45%_45%] bg-secondary-container text-on-secondary-container"
          >
            <Search className="size-8" />
          </span>
          <p className="font-display text-[18px] font-bold text-balance">Nothing by that name. Maybe another word?</p>
        </div>
      )}
    </div>
  )
}

export default SearchView
