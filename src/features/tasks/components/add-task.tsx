'use client'

import { Plus } from '@/components/icons'
import { useEffect, useRef } from 'react'
import type { Day } from '@/domain/dates/dates'
import { useUI } from '@/features/shell/store'
import { useTyped } from '../hooks/useTyped'
import TypedHint from './typed-hint'
import TypedArea from './typed-area'

type Props = {
  onAdd: (text: string | string[], dismissed: readonly string[]) => void
  /** The day it adds to; null for a Someday list. */
  day: Day | null
  id?: string
  label?: string
  onEscape?: () => void
}

/**
 * Plain text until hover or focus. Enter adds and stays ready for the next; Shift+Enter starts a new line.
 * Several lines: Enter adds a task each, Ctrl+Enter one task.
 */
const AddTask = ({ onAdd, day, id, label = 'Add a task', onEscape }: Props) => {
  const typed = useTyped(day)
  const { set } = typed
  const latest = useRef(set)
  useEffect(() => {
    latest.current = set
  })
  // Start this field with some text when asked, e.g. "# " for the header's "Section heading". Also when it was
  // asked on another page, before this field was here.
  useEffect(() => {
    const take = ({ prefill }: { prefill: { target: string; text: string } | null }) => {
      if (!prefill || prefill.target !== id) return
      useUI.getState().set({ prefill: null })
      latest.current(prefill.text)
      requestAnimationFrame(() => document.getElementById(id)?.focus())
    }
    take(useUI.getState())
    return useUI.subscribe(take)
  }, [id])

  const add = (text: string | string[]) => {
    onAdd(text, typed.dismissed)
    typed.set('')
  }

  return (
    <div className="group relative">
      <label className="flex min-h-11 items-start gap-3.75 rounded-[22px] px-2.75 py-2.5 text-text-muted transition-colors duration-120 focus-within:bg-surface-high hover:bg-surface-high/70">
        <Plus className="my-0.75 size-4.5 shrink-0" />
        <TypedArea
          typed={typed}
          id={id}
          placeholder="Add a task"
          aria-label={label}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              if (!typed.value.trim()) return
              if (!typed.lines || !(e.ctrlKey || e.metaKey)) add(typed.toAdd)
              else if (typed.lines.canJoin) add(typed.value)
            } else if (e.key === 'Escape') {
              typed.set('')
              e.currentTarget.blur()
              onEscape?.()
            }
          }}
          className="text-[15px] leading-6 font-medium text-text"
        />
      </label>
      {/* On the field's top edge, so a narrow column keeps its whole width for typing. */}
      <TypedHint typed={typed} onAdd={add} className="right-3 bottom-[calc(100%-7px)] max-w-[calc(100%-1.5rem)]" />
    </div>
  )
}

export default AddTask
