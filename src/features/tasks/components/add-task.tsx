'use client'

import { Plus } from '@/components/icons'
import { useEffect, useRef } from 'react'
import type { Day } from '@/domain/dates/dates'
import { LIMITS } from '@/domain/tasks/types'
import { useUI } from '@/features/shell/store'
import { useTyped } from '../hooks/useTyped'
import TypedInput from './typed-input'

type Props = {
  onAdd: (text: string, dismissed: readonly string[]) => void
  /** The day it adds to; null for a Someday list. */
  day: Day | null
  id?: string
}

/** Plain text until hover or focus. Enter adds and stays ready for the next. */
const AddTask = ({ onAdd, day, id }: Props) => {
  const typed = useTyped(day)
  const { set } = typed
  const latest = useRef(set)
  useEffect(() => {
    latest.current = set
  })
  // Start this field with some text when asked, e.g. "# " for the header's "Section heading".
  useEffect(
    () =>
      useUI.subscribe(({ prefill }) => {
        if (!prefill || prefill.target !== id) return
        useUI.getState().set({ prefill: null })
        latest.current(prefill.text)
        requestAnimationFrame(() => document.getElementById(id)?.focus())
      }),
    [id],
  )

  return (
    <div className="group relative">
      <label className="flex h-11 items-center gap-3.75 rounded-full px-2.75 text-text-muted transition-colors duration-120 focus-within:bg-surface-high hover:bg-surface-high/70">
        <Plus className="size-4.5 shrink-0" />
        <TypedInput
          typed={typed}
          id={id}
          maxLength={LIMITS.taskText}
          placeholder="Add a task"
          aria-label="Add a task"
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter' && typed.value.trim()) {
              onAdd(typed.value, typed.dismissed)
              typed.set('')
            } else if (e.key === 'Escape') {
              typed.set('')
              e.currentTarget.blur()
            }
          }}
          className="text-[15px] font-medium text-text"
        />
      </label>
      {/* On the field's top edge, so a narrow column keeps its whole width for typing. */}
      {typed.hint && (
        <span
          role="status"
          className="pointer-events-none absolute right-3 bottom-[calc(100%-7px)] max-w-[calc(100%-1.5rem)] animate-pop truncate rounded-full bg-tertiary-container px-2.5 py-1 text-[12px] leading-none font-bold text-on-tertiary-container"
        >
          {typed.hint}
        </span>
      )}
    </div>
  )
}

export default AddTask
