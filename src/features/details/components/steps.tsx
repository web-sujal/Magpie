'use client'

import { Check, Pencil, Plus, X } from '@/components/icons'
import { useRef, useState } from 'react'
import type { Step } from '@/domain/tasks/types'
import { LIMITS } from '@/domain/tasks/types'
import SpringCheck, { SpringStrike, SpringWord, useSpringCheck } from '@/components/react-bits/spring-check'
import RowAction from './row-action'

type Props = {
  steps: Step[]
  onAdd: (text: string) => void
  onToggle: (id: string, done: boolean) => void
  onRename: (id: string, text: string) => void
  onDelete: (id: string) => void
}

/** A step: tick, text you can edit in place, and edit or remove on hover. */
const StepRow = ({ step, onToggle, onRename, onDelete }: { step: Step } & Omit<Props, 'steps' | 'onAdd'>) => {
  const input = useRef<HTMLInputElement>(null)
  const t = useSpringCheck(step.done)
  // What is typed now: the line is as long as this.
  const [text, setText] = useState(step.text)
  return (
    <div className="group -mx-2.5 flex min-h-10 items-center gap-3 rounded-[12px] pr-1 pl-2.5 transition-colors duration-150 focus-within:bg-current/[0.05] hover:bg-current/[0.05] phone:min-h-12">
      <SpringCheck
        t={t}
        size="sm"
        checked={step.done}
        onChange={(done) => onToggle(step.id, done)}
        label={step.done ? 'Mark step as not done' : 'Mark step as done'}
      />
      <SpringWord t={t} className="relative min-w-0 flex-1 text-[14.5px] font-medium [@media(hover:none)]:text-[16px]">
        <input
          ref={input}
          aria-label="Step"
          onChange={(e) => setText(e.target.value)}
          defaultValue={step.text}
          maxLength={LIMITS.stepText}
          onBlur={(e) => e.target.value.trim() && e.target.value !== step.text && onRename(step.id, e.target.value)}
          enterKeyHint="done"
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
          }}
          className="w-full bg-transparent outline-none"
        />
        {/* A field cannot be struck through like text, so its line is drawn on the same words, unseen, on top. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre text-transparent [--strike:var(--text-muted)]"
        >
          <SpringStrike t={t}>{text}</SpringStrike>
        </span>
      </SpringWord>
      <span className="hidden group-focus-within:flex [@media(hover:hover)]:group-hover:flex [@media(hover:none)]:flex">
        <RowAction label="Edit step" title="Edit" onClick={() => input.current?.select()} className="phone:hidden">
          <Pencil fill className="size-4.5" />
        </RowAction>
        <RowAction label="Remove step" title="Remove" onClick={() => onDelete(step.id)}>
          <X className="size-4.5" />
        </RowAction>
      </span>
    </div>
  )
}

const Steps = ({ steps, onAdd, onToggle, onRename, onDelete }: Props) => {
  const [draft, setDraft] = useState('')
  const full = steps.length >= LIMITS.steps
  const commit = () => {
    if (!draft.trim()) return
    onAdd(draft)
    setDraft('')
  }

  return (
    <div className="flex flex-col">
      {steps.map((step) => (
        <StepRow key={step.id} step={step} onToggle={onToggle} onRename={onRename} onDelete={onDelete} />
      ))}
      {!full && (
        // A form, so the phone keyboard's Enter ("done") always submits; Android keyboards don't always send a key event.
        <form
          className="-mx-2.5 flex min-h-10 items-center gap-3 rounded-[12px] pr-1 pl-2.5 text-text-muted transition-colors duration-150 focus-within:bg-current/[0.05] hover:bg-current/[0.05] phone:min-h-12"
          onSubmit={(e) => {
            e.preventDefault()
            commit()
          }}
        >
          <Plus className="size-5" />
          <input
            value={draft}
            maxLength={LIMITS.stepText}
            placeholder="Add a step"
            aria-label="Add a step"
            enterKeyHint="done"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Escape') {
                setDraft('')
                e.currentTarget.blur()
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-text outline-none placeholder:text-text-muted [@media(hover:none)]:text-[16px]"
          />
          {draft.trim() && (
            <button
              type="submit"
              aria-label="Add step"
              onMouseDown={(e) => e.preventDefault()}
              className="grid size-9 animate-pop place-items-center rounded-[18px] bg-primary text-on-primary transition-morph active:rounded-xl"
            >
              <Check className="size-5" />
            </button>
          )}
        </form>
      )}
    </div>
  )
}

export default Steps
