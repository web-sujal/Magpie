'use client'

import { useEffect, useRef } from 'react'
import type { Day } from '@/domain/dates/dates'
import { LIMITS } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'
import { useTyped } from '../hooks/useTyped'
import { Marked } from './typed-input'

type Props = {
  initial: string
  /** The day the task is on; null in a Someday list. */
  day: Day | null
  /** The task is on a day, so a time typed alone does not move it. */
  stays?: boolean
  /** Headings are only text: no dates or repeats. */
  plain?: boolean
  onSave: (value: string, dismissed: readonly string[]) => void
  onCancel: () => void
  className?: string
  label: string
}

/** Edit in place. Enter saves, Escape cancels (TeuxDeux saved on Escape; we do not), leaving saves. */
const InlineInput = ({ initial, day, stays, plain, onSave, onCancel, className, label }: Props) => {
  const typed = useTyped(day, initial, stays)
  const { value } = typed
  const done = useRef(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const finish = (save: boolean) => {
    if (done.current) return
    done.current = true
    if (save && value.trim() && value !== initial) onSave(value, typed.dismissed)
    else onCancel()
  }

  return (
    <span className="relative block w-full">
      {!plain && (
        <span
          aria-hidden
          className={cn('pointer-events-none absolute inset-0 break-words whitespace-pre-wrap text-transparent', className)}
        >
          <Marked value={value} marks={typed.marks} />
        </span>
      )}
      <textarea
        ref={ref}
        aria-label={label}
        value={value}
        rows={1}
        maxLength={LIMITS.taskText}
        onChange={(e) => {
          // One line only: a pasted line break becomes a space.
          if (plain || e.target.value.includes('\n')) typed.set(e.target.value.replace(/\n/g, ' '))
          else typed.onChange(e.target, e.nativeEvent)
        }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            finish(true)
          } else if (e.key === 'Escape') {
            e.preventDefault()
            finish(false)
          }
        }}
        onBlur={() => finish(true)}
        className={cn('relative block w-full resize-none overflow-hidden bg-transparent outline-none', className)}
      />
      {!plain && typed.hint && (
        <span
          role="status"
          className="pointer-events-none absolute top-full left-0 z-10 mt-1.5 max-w-full animate-pop truncate rounded-full bg-tertiary-container px-2.5 py-1 text-[12px] leading-none font-bold text-on-tertiary-container shadow-md"
        >
          {typed.hint}
        </span>
      )}
    </span>
  )
}

export default InlineInput
