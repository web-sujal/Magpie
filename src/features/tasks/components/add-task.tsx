'use client'

import { Plus } from '@/components/icons'
import { forwardRef, useEffect, useState } from 'react'
import { describeRule } from '@/domain/repeat/rule'
import { parseQuickAdd } from '@/domain/tasks/quick-add'
import { LIMITS } from '@/domain/tasks/types'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'

type Props = { onAdd: (text: string) => void; allowRepeat: boolean; className?: string; id?: string }

/** Plain text until hover or focus. Enter adds and stays ready for the next. */
const AddTask = forwardRef<HTMLInputElement, Props>(({ onAdd, allowRepeat, className, id }, ref) => {
  const [value, setValue] = useState('')
  // Start this field with some text when asked, e.g. "# " for the header's "Section heading".
  useEffect(
    () =>
      useUI.subscribe(({ prefill }) => {
        if (!prefill || prefill.target !== id) return
        useUI.getState().set({ prefill: null })
        setValue(prefill.text)
        requestAnimationFrame(() => document.getElementById(id)?.focus())
      }),
    [id],
  )
  const parsed = parseQuickAdd(value, { allowRepeat })
  const hint = parsed?.kind === 'task' && parsed.repeat ? describeRule(parsed.repeat) : parsed?.kind === 'heading' ? 'Heading' : null

  return (
    <div className={cn('group relative', className)}>
      <label className="flex h-11 items-center gap-3.75 rounded-full px-2.75 text-text-muted transition-colors duration-120 focus-within:bg-surface-high hover:bg-surface-high/70">
        <Plus className="size-4.5 shrink-0" />
        <input
          ref={ref}
          id={id}
          value={value}
          maxLength={LIMITS.taskText}
          placeholder="Add a task"
          aria-label="Add a task"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter' && value.trim()) {
              onAdd(value)
              setValue('')
            } else if (e.key === 'Escape') {
              setValue('')
              e.currentTarget.blur()
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-text outline-none placeholder:text-text-muted"
        />
        {hint && (
          <span className="shrink-0 rounded-full bg-tertiary-container px-2 py-0.5 text-[11.5px] font-bold text-on-tertiary-container">
            {hint}
          </span>
        )}
      </label>
    </div>
  )
})
AddTask.displayName = 'AddTask'

export default AddTask
