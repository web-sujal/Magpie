'use client'

import { Plus, X } from '@/components/icons'
import { useState } from 'react'
import type { Step } from '@/domain/tasks/types'
import { LIMITS } from '@/domain/tasks/types'
import Checkbox from '@/components/shared/checkbox'
import { cn } from '@/lib/cn'

type Props = {
  steps: Step[]
  onAdd: (text: string) => void
  onToggle: (id: string, done: boolean) => void
  onRename: (id: string, text: string) => void
  onDelete: (id: string) => void
}

const Steps = ({ steps, onAdd, onToggle, onRename, onDelete }: Props) => {
  const [draft, setDraft] = useState('')
  const full = steps.length >= LIMITS.steps

  return (
    <div className="flex flex-col">
      {steps.map((step) => (
        <div key={step.id} className="group flex items-center gap-3 rounded-xl py-1.5 pr-1">
          <Checkbox
            size="sm"
            checked={step.done}
            onChange={(done) => onToggle(step.id, done)}
            label={step.done ? 'Mark step as not done' : 'Mark step as done'}
          />
          <input
            aria-label="Step"
            defaultValue={step.text}
            maxLength={LIMITS.stepText}
            onBlur={(e) => e.target.value.trim() && e.target.value !== step.text && onRename(step.id, e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
            }}
            className={cn(
              'min-w-0 flex-1 bg-transparent text-[14.5px] font-medium outline-none',
              step.done && 'text-text-muted line-through',
            )}
          />
          <button
            type="button"
            aria-label="Remove step"
            onClick={() => onDelete(step.id)}
            className="grid size-7 place-items-center rounded-full opacity-0 group-hover:opacity-100 hover:bg-surface-high focus:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
      {!full && (
        <label className="flex items-center gap-3 rounded-xl py-1.5 text-text-muted">
          <Plus className="size-5" />
          <input
            value={draft}
            maxLength={LIMITS.stepText}
            placeholder="Add a step"
            aria-label="Add a step"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Enter' && draft.trim()) {
                onAdd(draft)
                setDraft('')
              }
              if (e.key === 'Escape') e.currentTarget.blur()
            }}
            className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-text outline-none placeholder:text-text-muted"
          />
        </label>
      )}
    </div>
  )
}

export default Steps
