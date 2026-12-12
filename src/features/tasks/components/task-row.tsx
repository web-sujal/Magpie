'use client'

import { ChevronDown, ChevronRight, Link2, ListChecks, NotebookText, PanelRight, Repeat2, Trash2 } from '@/components/icons'
import { useState } from 'react'
import { weekdayOf } from '@/domain/dates/dates'
import type { Highlight } from '@/domain/tasks/types'
import Checkbox from '@/components/shared/checkbox'
import { cn } from '@/lib/cn'
import type { Item } from '../hooks/items'
import InlineInput from './inline-input'
import TaskText from './task-text'

export const HIGHLIGHT_CLASS: Record<Highlight, string> = {
  red: 'bg-red-container text-on-primary-container',
  amber: 'bg-amber-container text-on-amber-container',
  blue: 'bg-secondary-container text-on-secondary-container',
  teal: 'bg-tertiary-container text-on-tertiary-container',
}

/** Rows that appear after their list settled are new (added, moved in, undone): they pop in. */
const useFresh = (listBorn: number) => useState(() => typeof performance !== 'undefined' && performance.now() - listBorn > 700)[0]

const SELECTED = 'z-[1] rounded-[24px] shadow-[0_0_0_2.5px_var(--primary)] animate-select'

const WEEKDAY_LABEL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }

type Props = {
  item: Item
  selected: boolean
  editing: boolean
  /** Number of tasks under a folded heading. */
  foldedCount?: number
  /** When the list holding this row mounted (performance.now()). */
  listBorn: number
  onSelect: () => void
  onEdit: () => void
  onSave: (text: string) => void
  onCancel: () => void
  onToggle: (done: boolean) => void
  onFold: () => void
  onDetails: () => void
  onDelete: () => void
}

const TaskRow = ({
  item,
  selected,
  editing,
  foldedCount,
  listBorn,
  onSelect,
  onEdit,
  onSave,
  onCancel,
  onToggle,
  onFold,
  onDetails,
  onDelete,
}: Props) => {
  const done = item.done_at !== null
  const fresh = useFresh(listBorn)
  const [wasDone] = useState(done)

  if (item.kind === 'heading') {
    return (
      <div
        data-key={item.id}
        onClick={onSelect}
        className={cn(
          'group relative mt-2 flex items-center gap-2.5 rounded-xl py-1 pr-2.5 pl-3 transition-[background-color,border-radius] duration-300',
          selected ? SELECTED + ' rounded-[20px] bg-surface-highest' : 'hover:bg-current/[0.04]',
          fresh && !selected && 'animate-enter',
        )}
      >
        {editing ? (
          <InlineInput
            label="Heading"
            initial={item.text}
            onSave={onSave}
            onCancel={onCancel}
            className="text-[11.5px] font-bold tracking-[0.14em] uppercase"
          />
        ) : (
          <span onDoubleClick={onEdit} className="shrink-0 text-[11.5px] font-bold tracking-[0.14em] text-text-muted uppercase">
            {item.text}
          </span>
        )}
        {item.folded && foldedCount !== undefined && (
          <button
            type="button"
            aria-label={`Unfold, ${foldedCount} hidden`}
            onClick={(e) => {
              e.stopPropagation()
              onFold()
            }}
            className="h-5 min-w-6 rounded-[10px] bg-secondary-container px-1.75 text-[11.5px] font-bold text-on-secondary-container transition-[border-radius] duration-300 ease-spring hover:rounded-[5px]"
          >
            {foldedCount}
          </button>
        )}
        <span className="h-0.5 flex-1 rounded-full bg-outline-faint" />
        <RowPill onDetails={onDetails} onDelete={onDelete} onFold={onFold} folded={item.folded} centred />
      </div>
    )
  }

  const tint = item.highlight ? HIGHLIGHT_CLASS[item.highlight] : ''
  const meta = item.rolled_from || item.repeats || item.steps.total > 0 || item.hasNotes || item.hasLinks

  return (
    <div
      data-key={item.id}
      onClick={onSelect}
      className={cn(
        'group relative grid grid-cols-[26px_minmax(0,1fr)] items-start gap-2.5 rounded-row px-2 py-1.75 transition-[background-color,border-radius] duration-150 [@media(hover:none)]:py-2.75',
        tint || (selected ? 'bg-surface-highest' : 'hover:bg-current/[0.06]'),
        selected && SELECTED,
        fresh && !selected && 'animate-enter',
        done && !wasDone && 'animate-done',
      )}
    >
      <Checkbox checked={done} onChange={onToggle} label={done ? 'Mark as not done' : 'Mark as done'} tinted={!!item.highlight} />
      <div className="min-w-0 [@media(hover:hover)]:group-hover:mask-[linear-gradient(to_left,transparent_64px,black_104px)]">
        {editing ? (
          <InlineInput label="Task" initial={item.text} onSave={onSave} onCancel={onCancel} className="text-[15px] leading-6 font-medium" />
        ) : (
          <p
            onClick={(e) => {
              if (selected) {
                e.stopPropagation()
                onEdit()
              }
            }}
            className={cn(
              'text-[15px] leading-6 font-medium break-words',
              done && 'line-through decoration-[1.5px]',
              done && !tint && 'text-text-muted',
            )}
          >
            <TaskText text={item.text} />
          </p>
        )}
        {meta && !editing && (
          <div className="mt-0.75 flex h-4.5 items-center gap-2.5 text-[11.5px] font-semibold text-text-muted [[class*=-container]_&]:text-current">
            {item.rolled_from && <span>from {WEEKDAY_LABEL[weekdayOf(item.rolled_from)]}</span>}
            {item.repeats && <Repeat2 aria-label="Repeats" className="size-3.75" />}
            {item.steps.total > 0 && (
              <span className="flex items-center gap-1">
                <ListChecks aria-hidden className="size-3.75" />
                {item.steps.done}/{item.steps.total}
              </span>
            )}
            {item.hasNotes && <NotebookText aria-label="Has notes" className="size-3.75" />}
            {item.hasLinks && <Link2 aria-label="Has links" className="size-3.75" />}
          </div>
        )}
      </div>
      {!editing && <RowPill onDetails={onDetails} onDelete={onDelete} />}
    </div>
  )
}

/** Shown on hover: details and delete (and fold, for headings). The text fades beneath it instead of colliding. */
const RowPill = ({
  onDetails,
  onDelete,
  onFold,
  folded,
  centred,
}: {
  onDetails: () => void
  onDelete: () => void
  onFold?: () => void
  folded?: boolean
  centred?: boolean
}) => {
  const btn =
    'grid size-7 place-items-center rounded-[10px] transition-[border-radius,background-color] duration-300 ease-spring hover:rounded-full hover:bg-primary-container hover:text-on-primary-container'
  const stop = (run: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    run()
  }
  return (
    <div
      className={cn(
        'pointer-events-none absolute right-1 flex rounded-xl bg-surface-highest p-0.5 text-text opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 [@media(hover:none)]:hidden',
        centred ? 'top-1/2 -translate-y-1/2' : 'top-0.75',
      )}
    >
      {onFold && (
        <button
          type="button"
          aria-label={folded ? 'Unfold' : 'Fold'}
          aria-expanded={!folded}
          title="Fold (Space)"
          onClick={stop(onFold)}
          className={btn}
        >
          {folded ? <ChevronRight className="size-4.5" /> : <ChevronDown className="size-4.5" />}
        </button>
      )}
      <button type="button" aria-label="Details" title="Details (D)" onClick={stop(onDetails)} className={btn}>
        <PanelRight className="size-4.5" />
      </button>
      <button type="button" aria-label="Delete" title="Delete (Del)" onClick={stop(onDelete)} className={btn}>
        <Trash2 className="size-4.5" />
      </button>
    </div>
  )
}

export default TaskRow
