'use client'

import type { ReactNode } from 'react'
import { ArrowRight, Trash2 } from '@/components/icons'
import SwipeRow from '@/components/react-bits/swipe-row'
import { useUI, type Selection } from '@/features/shell/store'
import { haptic } from '@/lib/feedback'

type Props = {
  self: Selection
  onDelete: () => void
  /** Being dragged or edited: the finger is busy with something else. */
  disabled: boolean
  children: ReactNode
}

/** On the phone, a task slides left to show Move and Delete. All the way deletes it. */
const TaskSwipe = ({ self, onDelete, disabled, children }: Props) => {
  const open = useUI((s) => s.swiped === self.key)
  const set = useUI((s) => s.set)
  return (
    <SwipeRow
      open={open}
      onOpenChange={(next) => set({ swiped: next ? self.key : null })}
      onNotch={() => haptic('step')}
      disabled={disabled}
      actions={[
        {
          id: 'delete',
          label: 'Delete',
          icon: <Trash2 className="size-5.5" />,
          className: 'bg-primary text-on-primary',
          onSelect: onDelete,
        },
        {
          id: 'move',
          label: 'Move',
          icon: <ArrowRight className="size-5.5" />,
          className: 'bg-secondary-container text-on-secondary-container',
          onSelect: () => set({ selection: self, commandOpen: true, commandMode: 'move' }),
        },
      ]}
    >
      {children}
    </SwipeRow>
  )
}

export default TaskSwipe
