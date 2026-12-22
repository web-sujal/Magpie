'use client'

import { ArrowRight, Check, PanelBottomOpen, Tomorrow, Trash2, X } from '@/components/icons'
import { addDays } from '@/domain/dates/dates'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'

const Tool = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex h-13 min-w-13 flex-col items-center justify-center gap-0.5 rounded-full px-1.5 text-[11px] font-bold active:scale-95"
  >
    {children}
    {label}
  </button>
)

/** Replaces the dock while a task is selected. */
const TaskToolbar = () => {
  const selection = useUI((s) => s.selection)!
  const set = useUI((s) => s.set)
  const today = useToday()
  const actions = useTaskActions()
  const clear = () => set({ selection: null, editing: null })
  const from = 'day' in selection.place ? selection.place.day : today

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[max(14px,env(safe-area-inset-bottom))]">
      <div
        id="toolbar"
        role="toolbar"
        aria-label="Task"
        className="glass-bar pointer-events-auto relative flex animate-rise items-center gap-0.5 rounded-full p-1.5"
      >
        <Tool
          label="Done"
          onClick={() => {
            void actions.setDone(selection.ref, true)
            clear()
          }}
        >
          <Check className="size-5" />
        </Tool>
        <Tool
          label="Tomorrow"
          onClick={() => {
            void actions.toDay(selection.ref, addDays(from < today ? today : from, 1))
            clear()
          }}
        >
          <Tomorrow className="size-5" />
        </Tool>
        <Tool label="Move" onClick={() => set({ commandOpen: true, commandMode: 'move' })}>
          <ArrowRight className="size-5" />
        </Tool>
        <Tool label="Details" onClick={() => set({ details: selection })}>
          <PanelBottomOpen className="size-5" />
        </Tool>
        <Tool
          label="Delete"
          onClick={() => {
            void actions.remove(selection.ref)
            clear()
          }}
        >
          <Trash2 className="size-5" />
        </Tool>
        <button
          type="button"
          aria-label="Close"
          onClick={clear}
          className="ml-0.5 grid size-12 place-items-center rounded-full bg-surface-highest active:scale-95"
        >
          <X className="size-5" />
        </button>
      </div>
    </div>
  )
}

export default TaskToolbar
