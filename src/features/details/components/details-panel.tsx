'use client'

import { Bell, CalendarDays, ChevronDown, ChevronUp, ListTodo, Palette, Repeat2, Trash2, X } from '@/components/icons'
import { useEffect, useState } from 'react'
import { addDays, parts, weekdayOf } from '@/domain/dates/dates'
import { timeLabel } from '@/domain/dates/time'
import { HIGHLIGHTS, LIMITS, type Highlight } from '@/domain/tasks/types'
import Checkbox from '@/components/shared/checkbox'
import { find, isTyping } from '@/features/keyboard/hooks/nav'
import { orderedColumns } from '@/features/keyboard/hooks/useBoard'
import SheetGrip from '@/features/phone/components/sheet-grip'
import { useBackLayer } from '@/features/phone/hooks/useBackLayer'
import { useSheet } from '@/features/phone/hooks/useSheet'
import { useSetting } from '@/features/settings/hooks/useSetting'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { HIGHLIGHT_CLASS } from '@/features/tasks/components/task-row'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { cn } from '@/lib/cn'
import type { DetailChanges } from '@/data/commands/repeat'
import { useDetails } from '../hooks/useDetails'
import { useDetailsActions } from '../hooks/useDetailsActions'
import Notes from './notes'
import OptionRow from './option-row'
import RepeatEditor, { repeatLabel } from './repeat-editor'
import Resources from './resources'
import ScopeQuestion from './scope-question'
import Steps from './steps'
import TimeEditor from './time-editor'

const DAY = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const HIGHLIGHT_NAME: Record<Highlight, string> = { red: 'Red', amber: 'Amber', blue: 'Blue', teal: 'Teal' }

const UNCHANGED: DetailChanges = { notes: false, highlight: false, steps: [], links: [] }

export type DetailsPosition = 'right' | 'left' | 'centre'

/** Details over a light blur and dim. Name, notes and steps read as one page without boxes. */
const DetailsPanel = () => {
  const details = useUI((s) => s.details)
  return details ? <Panel key={details.key} /> : null
}

const Panel = () => {
  const selection = useUI((s) => s.details)!
  const rows = useUI((s) => s.detailsRows)
  const set = useUI((s) => s.set)
  const today = useToday()
  const [position] = useSetting<DetailsPosition>('detailsPosition', 'right')
  const data = useDetails(selection.ref)
  const tasks = useTaskActions()
  const actions = useDetailsActions()
  const [title, setTitle] = useState<string | null>(null)
  const [askScope, setAskScope] = useState<string | null>(null)
  // Changed on this day of a repeat, and not yet said whether later ones get it too.
  const [changed, setChanged] = useState(UNCHANGED)
  const phone = usePhone()
  const { ref: sheet, dismiss: close } = useSheet(phone, () => set({ details: null }))
  useBackLayer(phone, close)

  // Esc leaves a field first, then closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The move picker is open on top, and closes itself.
      if (e.key !== 'Escape' || useUI.getState().commandOpen) return
      e.stopPropagation()
      if (isTyping(document.activeElement)) (document.activeElement as HTMLElement).blur()
      else close()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  useEffect(() => {
    if (data === null) set({ details: null })
  })

  if (!data) return null
  const { task, steps, links, series, list } = data
  const ref = selection.ref

  const go = (delta: number) => {
    const columns = orderedColumns()
    const pos = find(columns, selection.key)
    if (!pos) return
    const item = columns[pos.col].items[pos.row + delta]
    if (item) {
      const next = { key: item.key, ref: item.ref, place: columns[pos.col].place }
      set({ details: next, selection: next })
    }
  }

  const remove = () =>
    close(() => {
      set({ selection: null })
      void tasks.remove(ref)
    })

  const edit = (patch: { notes: string } | { highlight: Highlight | null }) => {
    void tasks.edit(ref, patch)
    setChanged((was) => ({ ...was, ...('notes' in patch ? { notes: true } : { highlight: true }) }))
  }
  const changedRow = (table: 'steps' | 'links', id: string | null) => {
    if (id) setChanged((was) => ({ ...was, [table]: [...new Set([...was[table], id])] }))
  }
  // Putting a note or colour back to what the repeat has leaves nothing to ask.
  const askLater =
    task.repeats &&
    series !== null &&
    ((changed.notes && task.notes !== series.notes) ||
      (changed.highlight && task.highlight !== series.highlight) ||
      changed.steps.length > 0 ||
      changed.links.length > 0)

  const where = task.scheduled_on
    ? `${task.scheduled_on === today ? 'Today' : task.scheduled_on === addDays(today, 1) ? 'Tomorrow' : DAY[weekdayOf(task.scheduled_on)]}, ${DAY[weekdayOf(task.scheduled_on)]} ${parts(task.scheduled_on).date} ${MONTHS[parts(task.scheduled_on).month - 1]}`
    : (list?.name ?? 'Someday')

  const saveTitle = (value: string) => {
    setTitle(null)
    const clean = value.replace(/\s+/g, ' ').trim()
    if (!clean || clean === task.text) return
    if (task.repeats && series) setAskScope(clean)
    else void tasks.edit(ref, { text: clean })
  }

  return (
    <div
      className="fixed inset-0 z-40 animate-fade bg-scrim backdrop-blur-[5px]"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <aside
        ref={sheet}
        data-sheet={phone || undefined}
        role="dialog"
        aria-label="Task details"
        className={cn(
          'absolute flex flex-col bg-bg shadow-2xl',
          phone
            ? 'inset-x-0 top-[6dvh] bottom-0 animate-sheet rounded-t-dialog'
            : cn(
                // A card as tall as what it holds (the mock), never taller than the window.
                'max-h-[calc(100dvh-2rem)] w-[min(460px,calc(100vw-2rem))] rounded-dialog',
                position === 'left'
                  ? 'top-4 left-4 animate-in-left'
                  : position === 'centre'
                    ? 'top-1/2 left-1/2 w-[min(600px,calc(100vw-3rem))] -translate-1/2 animate-pop'
                    : 'top-4 right-4 animate-in-right',
              ),
        )}
      >
        {phone && <SheetGrip onClose={() => close()} />}
        <header className="flex items-center gap-2 px-7 pt-6 pb-2 text-[14px] font-semibold text-text-muted phone:gap-1 phone:pr-3 phone:pl-5">
          <button
            type="button"
            title="Move to…"
            onClick={() => set({ selection, commandOpen: true, commandMode: 'move' })}
            className="-ml-3 flex h-9 min-w-0 items-center gap-2 rounded-full px-3 transition-morph hover:bg-surface-high active:rounded-xl active:bg-surface-high phone:ml-0 phone:h-12 phone:rounded-[24px] phone:bg-secondary-container phone:px-4 phone:font-bold phone:text-on-secondary-container phone:active:rounded-[14px]"
          >
            {task.scheduled_on ? <CalendarDays className="size-4.5" /> : <ListTodo className="size-4.5" />}
            <span className="truncate">{where}</span>
            <ChevronDown className="size-4" />
          </button>
          <span className="flex-1" />
          {phone ? (
            // Where the arrows are on a desktop: on the phone the list is one tap away, and this saves a whole row.
            <button type="button" aria-label="Delete" onClick={remove} className="grid size-12 place-items-center rounded-full">
              <Trash2 className="size-5.5" />
            </button>
          ) : (
            <>
              <button
                type="button"
                aria-label="Previous task"
                onClick={() => go(-1)}
                className="grid size-9 place-items-center rounded-full hover:bg-surface-high"
              >
                <ChevronUp className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next task"
                onClick={() => go(1)}
                className="grid size-9 place-items-center rounded-full hover:bg-surface-high"
              >
                <ChevronDown className="size-5" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label="Close details"
            onClick={() => close()}
            className="grid size-9 place-items-center rounded-full hover:bg-surface-high phone:size-12"
          >
            <X className="size-5 phone:size-5.5" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-7 pt-3 pb-6 phone:px-5 phone:pb-[calc(32px+env(safe-area-inset-bottom))]">
          <div className="flex items-start gap-4">
            {task.kind === 'task' && (
              <span className="pt-0.5">
                <Checkbox
                  size="lg"
                  checked={task.done_at !== null}
                  onChange={(done) => void tasks.setDone(ref, done)}
                  label={task.done_at ? 'Mark as not done' : 'Mark as done'}
                />
              </span>
            )}
            <textarea
              aria-label="Task name"
              value={title ?? task.text}
              maxLength={LIMITS.taskText}
              rows={1}
              onFocus={() => setTitle(task.text)}
              onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
              onBlur={(e) => saveTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.currentTarget.blur()
                }
              }}
              ref={(el) => {
                if (el) {
                  el.style.height = '0px'
                  el.style.height = `${el.scrollHeight}px`
                }
              }}
              className="min-w-0 flex-1 resize-none overflow-hidden bg-transparent font-display text-[26px] leading-tight font-extrabold outline-none"
            />
          </div>

          {askScope && (
            <ScopeQuestion
              question="Rename which ones?"
              onOne={() => {
                void actions.renameOccurrence(ref, askScope, 'one')
                setAskScope(null)
              }}
              onLater={() => {
                void actions.renameOccurrence(ref, askScope, 'later')
                setAskScope(null)
              }}
            />
          )}

          <div className="pl-11">
            <Notes value={task.notes} onChange={(notes) => edit({ notes })} />
          </div>

          {task.kind === 'task' && (
            <div className="pl-10">
              <Steps
                steps={steps}
                onAdd={async (text) => changedRow('steps', await actions.addStep(ref, text))}
                onToggle={(id, done) => void actions.updateStep(ref, id, { done })}
                onRename={(id, text) => {
                  void actions.updateStep(ref, id, { text })
                  changedRow('steps', id)
                }}
                onDelete={(id) => {
                  void actions.deleteStep(ref, id)
                  changedRow('steps', id)
                }}
              />
            </div>
          )}

          <div className="pl-11">
            <p className="mb-1 text-[12.5px] font-bold text-text-muted">Resources</p>
            <Resources
              links={links}
              taskText={task.text}
              onAdd={async (url) => {
                const id = await actions.addLink(ref, url)
                changedRow('links', id)
                return id
              }}
              onEdit={(id, patch) => {
                void actions.updateLink(ref, id, patch)
                changedRow('links', id)
              }}
              onRemove={(id) => {
                void actions.removeLink(ref, id)
                changedRow('links', id)
              }}
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-outline-faint pt-4">
            {task.kind === 'task' && (
              <OptionRow
                icon={<Bell className="size-4.5" />}
                iconClass="bg-tertiary-container text-on-tertiary-container"
                label="Remind me"
                value={task.scheduled_on && task.at_time ? timeLabel(task.at_time) : 'No time'}
                open={rows.time}
                onToggle={() => set({ detailsRows: { ...rows, time: !rows.time } })}
              >
                <TimeEditor
                  value={task.at_time ?? null}
                  day={task.scheduled_on}
                  repeats={task.repeats}
                  phone={phone}
                  onChange={(time) => void actions.setTime(ref, time)}
                />
              </OptionRow>
            )}
            {task.kind === 'task' && (
              <OptionRow
                icon={<Repeat2 className="size-4.5" />}
                iconClass="bg-secondary-container text-on-secondary-container"
                label="Repeat"
                value={repeatLabel(series)}
                open={rows.repeat}
                onToggle={() => set({ detailsRows: { ...rows, repeat: !rows.repeat } })}
              >
                <RepeatEditor series={series} day={task.scheduled_on} onChange={(rule) => void actions.setRepeat(ref, rule)} />
              </OptionRow>
            )}
            <OptionRow
              icon={<Palette fill className="size-4.5" />}
              iconClass="bg-amber-container text-on-amber-container"
              label="Highlight"
              value={
                task.highlight ? (
                  <span className={cn('rounded-full px-2.5 py-0.5', HIGHLIGHT_CLASS[task.highlight])}>
                    {HIGHLIGHT_NAME[task.highlight]}
                  </span>
                ) : (
                  'None'
                )
              }
              open={rows.highlight}
              onToggle={() => set({ detailsRows: { ...rows, highlight: !rows.highlight } })}
            >
              <div className="choices flex gap-1.5" role="group" aria-label="Highlight">
                <button
                  type="button"
                  aria-pressed={!task.highlight}
                  onClick={() => edit({ highlight: null })}
                  className={cn('h-9 rounded-full px-3.5 text-[13px] font-bold', !task.highlight ? 'bg-text text-bg' : 'bg-surface-high')}
                >
                  None
                </button>
                {HIGHLIGHTS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    aria-pressed={task.highlight === h}
                    onClick={() => edit({ highlight: h })}
                    className={cn(
                      'h-9 rounded-full px-3.5 text-[13px] font-bold outline-2 outline-offset-1',
                      HIGHLIGHT_CLASS[h],
                      task.highlight === h ? 'outline-current' : 'outline-transparent',
                    )}
                  >
                    {HIGHLIGHT_NAME[h]}
                  </button>
                ))}
              </div>
            </OptionRow>
          </div>
        </div>

        {askLater && (
          <ScopeQuestion
            question="Saved here. Later ones too?"
            className="mx-5 animate-pop phone:mx-4 phone:mb-[max(16px,env(safe-area-inset-bottom))]"
            onOne={() => setChanged(UNCHANGED)}
            onLater={() => {
              void actions.carryForward(ref, changed)
              setChanged(UNCHANGED)
            }}
          />
        )}

        {!phone && (
          <footer className="flex items-center gap-2 px-7 pt-2.5 pb-4 text-[12.5px] font-semibold text-text-muted">
            <kbd className="grid size-6 place-items-center rounded-md bg-surface-high font-sans text-[11px] font-bold">J</kbd>
            <kbd className="grid size-6 place-items-center rounded-md bg-surface-high font-sans text-[11px] font-bold">K</kbd>
            next, previous
            <button
              type="button"
              onClick={remove}
              className="ml-auto flex h-9 items-center gap-2 rounded-[18px] bg-surface-low px-3.5 font-bold text-text transition-morph hover:bg-surface-high active:scale-95 active:rounded-[12px]"
            >
              <Trash2 fill className="size-4.5" /> Delete
            </button>
          </footer>
        )}
      </aside>
    </div>
  )
}

export default DetailsPanel
