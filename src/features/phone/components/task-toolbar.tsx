'use client'

import type { ReactNode } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronRight, PanelBottomOpen, Tomorrow, Trash2, Undo } from '@/components/icons'
import { addDays } from '@/domain/dates/dates'
import { useBoardStore } from '@/features/keyboard/hooks/useBoard'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useMoveTo } from '@/features/tasks/hooks/useMoveTo'
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions'
import { useBackLayer } from '../hooks/useBackLayer'

const Tool = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex h-13 min-w-14 flex-col items-center justify-center gap-0.5 rounded-[26px] px-1.5 text-[12px] font-bold transition-morph active:rounded-[16px]"
  >
    {children}
    {label}
  </button>
)

/**
 * Takes the dock's place while a task is selected, in the same shape: what else you can do in the bar, and what you
 * most likely want where `+` was. Back, or a tap anywhere else, puts the dock back.
 */
const TaskToolbar = () => {
  const selection = useUI((s) => s.selection)!
  const set = useUI((s) => s.set)
  const today = useToday()
  const actions = useTaskActions()
  const moveTo = useMoveTo()
  const item = useBoardStore((s) => {
    for (const column of Object.values(s.columns)) {
      const found = column.items.find((i) => i.key === selection.key)
      if (found) return found
    }
  })
  const clear = () => set({ selection: null, editing: null })
  useBackLayer(true, clear)

  const from = 'day' in selection.place ? selection.place.day : null
  const tomorrow = addDays(today, 1)
  const next = from && from > today ? addDays(from, 1) : tomorrow
  const heading = item?.kind === 'heading'
  const [main, Icon] = heading
    ? item.folded
      ? (['Unfold', ChevronRight] as const)
      : (['Fold', ChevronDown] as const)
    : item?.done
      ? (['Reopen', Undo] as const)
      : (['Done', Check] as const)

  return (
    <div role="toolbar" aria-label="Task" className="flex animate-dock-swap items-end justify-center gap-3">
      <div id="toolbar" className="glass-bar pointer-events-auto relative flex items-center rounded-full p-1.5">
        <Tool label={next === tomorrow ? 'Tomorrow' : 'Next day'} onClick={() => void moveTo({ day: next })}>
          <Tomorrow className="size-5.5" />
        </Tool>
        <Tool label="Move" onClick={() => set({ commandOpen: true, commandMode: 'move' })}>
          <ArrowRight className="size-5.5" />
        </Tool>
        <Tool label="Details" onClick={() => set({ details: selection })}>
          <PanelBottomOpen className="size-5.5" />
        </Tool>
        <Tool
          label="Delete"
          onClick={() => {
            void actions.remove(selection.ref)
            clear()
          }}
        >
          <Trash2 className="size-5.5" />
        </Tool>
      </div>
      <button
        type="button"
        onClick={() => {
          if (heading) void actions.fold(selection.key)
          else void actions.setDone(selection.ref, !item?.done)
          clear()
        }}
        className="pointer-events-auto flex size-16 flex-col items-center justify-center gap-0.5 rounded-[22px] bg-primary text-[12px] font-bold text-on-primary shadow-lg transition-morph active:scale-[0.94] active:rounded-[32px]"
      >
        <Icon className="size-6" />
        {main}
      </button>
    </div>
  )
}

export default TaskToolbar
