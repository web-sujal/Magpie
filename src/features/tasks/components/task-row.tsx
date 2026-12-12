'use client'

import { ChevronDown, ChevronRight, Link2, ListChecks, NotebookText, PanelRight, Repeat2, Trash2 } from '@/components/icons'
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

const WEEKDAY_LABEL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }

type Props = {
  item: Item
  selected: boolean
  editing: boolean
  /** Number of tasks under a folded heading. */
  foldedCount?: number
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

  if (item.kind === 'heading') {
    return (
      <div
        data-key={item.id}
        onClick={onSelect}
        className={cn(
          'group relative mt-3 flex items-center gap-1.5 rounded-row px-2.5 py-1.5 outline-2 -outline-offset-2',
          selected ? 'outline-primary' : 'outline-transparent',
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
        <button
          type="button"
          aria-label={item.folded ? 'Unfold' : 'Fold'}
          aria-expanded={!item.folded}
          onClick={(e) => {
            e.stopPropagation()
            onFold()
          }}
          className={cn(
            'grid size-5 place-items-center rounded-md text-text-muted hover:bg-surface-highest',
            !item.folded && 'opacity-0 group-hover:opacity-100 focus:opacity-100',
          )}
        >
          {item.folded ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
        </button>
        {item.folded && foldedCount !== undefined && (
          <span className="rounded-full bg-surface-highest px-2 text-[11.5px] font-bold text-text-muted">{foldedCount}</span>
        )}
        <span className="h-px flex-1 bg-outline-faint" />
        <RowPill onDetails={onDetails} onDelete={onDelete} />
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
        'group relative grid grid-cols-[26px_minmax(0,1fr)] items-start gap-2.5 rounded-row py-2.25 pr-2.5 pl-2 outline-2 -outline-offset-2 transition-colors',
        tint || 'hover:bg-surface-high/60',
        selected ? 'outline-primary' : 'outline-transparent',
        done && 'opacity-60',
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
            className={cn('text-[15px] leading-6 font-medium break-words', done && 'line-through decoration-current/50')}
          >
            <TaskText text={item.text} />
          </p>
        )}
        {meta && !editing && (
          <div className="mt-0.5 flex items-center gap-2.5 text-[11.5px] font-semibold text-current/70">
            {item.rolled_from && <span>from {WEEKDAY_LABEL[weekdayOf(item.rolled_from)]}</span>}
            {item.repeats && <Repeat2 aria-label="Repeats" className="size-3.5" />}
            {item.steps.total > 0 && (
              <span className="flex items-center gap-1">
                <ListChecks aria-hidden className="size-3.5" />
                {item.steps.done}/{item.steps.total}
              </span>
            )}
            {item.hasNotes && <NotebookText aria-label="Has notes" className="size-3.5" />}
            {item.hasLinks && <Link2 aria-label="Has links" className="size-3.5" />}
          </div>
        )}
      </div>
      {!editing && <RowPill onDetails={onDetails} onDelete={onDelete} />}
    </div>
  )
}

/** Shown on hover: details and delete. The text fades beneath it instead of colliding. */
const RowPill = ({ onDetails, onDelete }: { onDetails: () => void; onDelete: () => void }) => (
  <div className="pointer-events-none absolute top-1.5 right-1.5 flex gap-0.5 rounded-full bg-surface-highest p-0.5 opacity-0 shadow-sm transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 [@media(hover:none)]:hidden">
    <button
      type="button"
      aria-label="Details"
      title="Details (D)"
      onClick={(e) => {
        e.stopPropagation()
        onDetails()
      }}
      className="grid size-7 place-items-center rounded-full hover:bg-surface-high"
    >
      <PanelRight className="size-4" />
    </button>
    <button
      type="button"
      aria-label="Delete"
      title="Delete (Del)"
      onClick={(e) => {
        e.stopPropagation()
        onDelete()
      }}
      className="grid size-7 place-items-center rounded-full hover:bg-surface-high"
    >
      <Trash2 className="size-4" />
    </button>
  </div>
)

export default TaskRow
