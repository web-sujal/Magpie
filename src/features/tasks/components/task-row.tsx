'use client'

import { Bell, ChevronDown, ChevronRight, EditNote, Link2, ListChecks, NotebookText, Repeat2, Trash2 } from '@/components/icons'
import { useState, type AnimationEvent } from 'react'
import { weekdayOf } from '@/domain/dates/dates'
import { timeLabel } from '@/domain/dates/time'
import type { Highlight } from '@/domain/tasks/types'
import SpringCheck, { SpringStrike, SpringWord, useSpringCheck } from '@/components/react-bits/spring-check'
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

/**
 * Rows that appear after their list settled are new (added, moved in, undone): they pop in, once. The class goes when
 * it has played: left on, it would play again whenever the row changes place in the page or is deselected.
 */
const useFresh = (listBorn: number) => {
  const [fresh, setFresh] = useState(() => typeof performance !== 'undefined' && performance.now() - listBorn > 700)
  return {
    className: fresh ? 'animate-enter' : undefined,
    onAnimationEnd: (e: AnimationEvent) => e.animationName === 'enter' && setFresh(false),
  }
}

const SELECTED = 'z-[1] rounded-[24px] shadow-[0_0_0_2.5px_var(--primary)]'

const WEEKDAY_LABEL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }

type Props = {
  item: Item
  selected: boolean
  editing: boolean
  /** What a folded heading says about the tasks under it: how many, or how many are done ("1/7"). */
  foldedCount?: string
  /** When the list holding this row mounted (performance.now()). */
  listBorn: number
  onSelect: () => void
  onEdit: () => void
  onSave: (text: string, dismissed: readonly string[]) => void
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
  const t = useSpringCheck(done)

  if (item.kind === 'heading') {
    return (
      <div
        data-key={item.id}
        data-selected={selected}
        onClick={onSelect}
        onAnimationEnd={fresh.onAnimationEnd}
        className={cn(
          'group relative mt-3 flex items-center gap-2.5 rounded-xl py-1 pr-2.5 pl-3 transition-[background-color,border-radius] duration-150 phone:scroll-mb-32 [@media(hover:none)]:min-h-11 [@media(hover:none)]:select-none',
          selected ? SELECTED + ' rounded-[20px]' : 'hover:bg-surface-high/60',
          fresh.className,
        )}
      >
        {editing ? (
          <InlineInput
            label="Heading"
            plain
            day={item.scheduled_on}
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
            className="h-5 min-w-6 rounded-[10px] bg-secondary-container px-1.75 text-[11.5px] font-bold text-on-secondary-container transition-morph hover:rounded-[5px]"
          >
            {foldedCount}
          </button>
        )}
        <span className="h-px flex-1 rounded-full bg-outline-faint phone:hidden [@media(hover:none)]:hidden" />
        {/* No hover to show the pill: the line and its arrow fold instead, and the name still selects. */}
        <button
          type="button"
          aria-label={item.folded ? 'Unfold' : 'Fold'}
          aria-expanded={!item.folded}
          onClick={(e) => {
            e.stopPropagation()
            onFold()
          }}
          className="-my-1 hidden min-h-11 min-w-12 flex-1 items-center gap-2 text-text-muted phone:flex [@media(hover:none)]:flex"
        >
          <span className="h-px flex-1 rounded-full bg-outline-faint" />
          <ChevronRight className={cn('size-5.5 transition-transform duration-150 ease-out', !item.folded && 'rotate-90')} />
        </button>
        <RowPill onDetails={onDetails} onDelete={onDelete} onFold={onFold} folded={item.folded} centred />
      </div>
    )
  }

  const tint = item.highlight ? HIGHLIGHT_CLASS[item.highlight] : ''
  const time = item.scheduled_on ? item.at_time : null
  const meta = time || item.rolled_from || item.repeats || item.steps.total > 0 || item.hasNotes || item.hasLinks

  return (
    <div
      data-key={item.id}
      data-selected={selected}
      onClick={onSelect}
      onAnimationEnd={fresh.onAnimationEnd}
      className={cn(
        'group relative grid grid-cols-[26px_minmax(0,1fr)] items-start gap-2.5 rounded-row px-2 py-1.75 transition-[background-color,border-radius] duration-150 phone:scroll-mb-32 [@media(hover:none)]:py-3 [@media(hover:none)]:select-none',
        tint || (!selected && 'hover:bg-surface-high/60'),
        selected && SELECTED,
        fresh.className,
      )}
    >
      <SpringCheck t={t} checked={done} onChange={onToggle} label={done ? 'Mark as not done' : 'Mark as done'} tinted={!!item.highlight} />
      <div className="min-w-0 [@media(hover:hover)]:group-hover:mask-[linear-gradient(to_left,transparent_64px,black_104px)]">
        {editing ? (
          <InlineInput
            label="Task"
            initial={item.text}
            day={item.repeats ? null : item.scheduled_on}
            stays={item.scheduled_on !== null}
            onSave={onSave}
            onCancel={onCancel}
            className="text-[15px] leading-6 font-medium phone:text-[16px]"
          />
        ) : (
          <p
            onClick={(e) => {
              // Touch: a second tap opens details instead (task-list).
              if (selected && !matchMedia('(hover: none)').matches) {
                e.stopPropagation()
                onEdit()
              }
            }}
            className="text-[15px] leading-6 font-medium break-words phone:text-[16px]"
          >
            <SpringWord t={t} keep={!!tint}>
              <SpringStrike t={t}>
                <TaskText text={item.text} />
              </SpringStrike>
            </SpringWord>
            {/* A space, not a margin: when the rest wraps to its own line it starts at the edge. */}
            {meta && <span aria-hidden className="tracking-[4px] phone:before:content-['_']" />}
            {meta && <Meta item={item} />}
          </p>
        )}
      </div>
      {!editing && <RowPill onDetails={onDetails} onDelete={onDelete} />}
    </div>
  )
}

/** What else a task carries, small and quiet at the end of its text, so it never costs a line of its own. */
const Meta = ({ item }: { item: Item }) => (
  <span className="ml-2 inline-flex h-6 items-center gap-2 align-top text-[12px] font-semibold whitespace-nowrap text-text-muted phone:ml-0 [[class*=-container]_&]:text-current/75">
    {item.scheduled_on && item.at_time && (
      <span className="flex items-center gap-1">
        <Bell aria-hidden className="size-3.75" />
        {timeLabel(item.at_time)}
      </span>
    )}
    {item.rolled_from && !item.turn && <span>from {WEEKDAY_LABEL[weekdayOf(item.rolled_from)]}</span>}
    {item.repeats && (
      <span className="flex items-center gap-1">
        <Repeat2 aria-label="Repeats" className="size-3.75" />
        {item.turn && (item.turn.of === 1 ? 'this week' : `${item.turn.nth} of ${item.turn.of}`)}
      </span>
    )}
    {item.steps.total > 0 && (
      <span className="flex items-center gap-1">
        <ListChecks aria-hidden className="size-3.75" />
        {item.steps.done}/{item.steps.total}
      </span>
    )}
    {item.hasNotes && <NotebookText aria-label="Has notes" className="size-3.75" />}
    {item.hasLinks && <Link2 aria-label="Has links" className="size-3.75" />}
  </span>
)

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
  const btn = 'grid size-7 place-items-center rounded-[10px] transition-morph hover:rounded-[14px] hover:bg-white/15 hover:text-white'
  const stop = (run: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    run()
  }
  return (
    <div
      className={cn(
        'pointer-events-none absolute right-1 flex rounded-xl bg-row-tools p-0.5 text-white/85 opacity-0 transition-opacity duration-100 group-hover:pointer-events-auto group-hover:opacity-100 [@media(hover:none)]:hidden',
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
        <EditNote className="size-4.5" />
      </button>
      <button type="button" aria-label="Delete" title="Delete (Del)" onClick={stop(onDelete)} className={btn}>
        <Trash2 className="size-4.5" />
      </button>
    </div>
  )
}

export default TaskRow
