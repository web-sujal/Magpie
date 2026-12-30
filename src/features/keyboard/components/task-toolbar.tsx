'use client'

import type { ReactNode } from 'react'
import { AddBelow, ArrowRight, Check, EditNote, Highlighter, Pencil, Repeat2, Trash2 } from '@/components/icons'
import { useUI } from '@/features/shell/store'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { startBelow } from '@/features/tasks/hooks/below'
import { useBoardStore } from '../hooks/useBoard'

const Tool = ({ label, keys, onClick, children }: { label: string; keys: string; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    aria-keyshortcuts={keys}
    onClick={onClick}
    className="group/tool relative grid size-11 place-items-center rounded-[22px] transition-morph hover:bg-current/[0.08] active:scale-90 active:rounded-[14px]"
  >
    {children}
    <span className="pointer-events-none absolute bottom-full mb-2.5 flex translate-y-1 items-center gap-1.5 rounded-full bg-text py-1 pr-1 pl-2.5 text-[12px] font-semibold whitespace-nowrap text-bg opacity-0 transition-[opacity,translate] duration-150 group-hover/tool:translate-y-0 group-hover/tool:opacity-100">
      {label}
      <kbd className="grid h-5 min-w-5 place-items-center rounded-full bg-current/[0.16] px-1.5 font-sans text-[11px] font-bold">
        {keys}
      </kbd>
    </span>
  </button>
)

/** Desktop: what a selected task can do, with its key, so the shortcuts can be learned by clicking. */
const TaskToolbar = () => {
  const ui = useUI()
  const actions = useTaskActions()
  const sel = ui.selection
  const item = useBoardStore((s) => {
    for (const column of Object.values(s.columns)) {
      const found = column.items.find((i) => i.key === sel?.key)
      if (found) return found
    }
  })
  if (!sel || !item || ui.editing || ui.details || ui.commandOpen || ui.helpOpen || ui.calendarOpen) return null
  const task = item.kind === 'task'

  return (
    <div
      id="task-toolbar"
      role="toolbar"
      aria-label="Task"
      className="glass-bar fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 animate-dock-in items-center gap-0.5 rounded-full p-1.5"
    >
      {task && (
        <Tool label={item.done ? 'Reopen' : 'Complete'} keys="X" onClick={() => void actions.setDone(sel.ref, !item.done)}>
          <Check className="size-5" />
        </Tool>
      )}
      <Tool label="Edit" keys="E" onClick={() => ui.set({ editing: sel.key })}>
        <Pencil className="size-5" />
      </Tool>
      {task && (
        <>
          <Tool label="Details" keys="D" onClick={() => ui.set({ details: sel })}>
            <EditNote className="size-5" />
          </Tool>
          <Tool label="Repeat" keys="R" onClick={() => ui.set({ details: sel, detailsRows: { ...ui.detailsRows, repeat: true } })}>
            <Repeat2 className="size-5" />
          </Tool>
          <Tool label="Highlight" keys="C" onClick={() => void actions.cycleHighlight(sel.ref, sel.key)}>
            <Highlighter className="size-5" />
          </Tool>
        </>
      )}
      {item.placed && (
        <Tool label="Add below" keys="N" onClick={() => startBelow(sel)}>
          <AddBelow className="size-5" />
        </Tool>
      )}
      <Tool label="Move to…" keys="M" onClick={() => ui.set({ commandOpen: true, commandMode: 'move' })}>
        <ArrowRight className="size-5" />
      </Tool>
      <span className="mx-1 h-6 w-px bg-current/15" />
      <Tool
        label="Delete"
        keys="Del"
        onClick={() => {
          void actions.remove(sel.ref)
          ui.set({ selection: null })
        }}
      >
        <Trash2 className="size-5" />
      </Tool>
    </div>
  )
}

export default TaskToolbar
