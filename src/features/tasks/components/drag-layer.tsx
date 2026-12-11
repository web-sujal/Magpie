'use client'

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useState, type ReactNode } from 'react'
import { useUI } from '@/features/shell/store'
import { dropIndex, type DragData, type DropData } from '../hooks/drop'
import { useTaskActions } from '../hooks/useTaskActions'

/** Prefer the task under the pointer; fall back to the column it is over. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  const task = hits.find((h) => h.data?.droppableContainer.data.current?.kind === 'task')
  if (task) return [task]
  return hits.length ? hits : rectIntersection(args)
}

/**
 * Drag and drop for days and Someday. Mouse drags after a small move; touch
 * needs a long press so scrolling still works.
 */
const DragLayer = ({ children }: { children: ReactNode }) => {
  const actions = useTaskActions()
  const set = useUI((s) => s.set)
  const [dragging, setDragging] = useState<{ text: string } | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 280, tolerance: 8 } }),
  )

  const onStart = (e: DragStartEvent) => {
    setDragging({ text: String(e.active.data.current?.text ?? '') })
    set({ editing: null })
  }

  const onEnd = (e: DragEndEvent) => {
    setDragging(null)
    const active = e.active.data.current as (DragData & { ref: Parameters<typeof actions.move>[0] }) | undefined
    const over = e.over?.data.current as DragData | DropData | undefined
    if (!active || !over || e.active.id === e.over?.id) return
    const { place, index } = dropIndex(active, over)
    void actions.move(active.ref, place, index)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onStart}
      onDragEnd={onEnd}
      onDragCancel={() => setDragging(null)}
    >
      {children}
      <DragOverlay dropAnimation={{ duration: 260, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
        {dragging && (
          <div className="rotate-1 rounded-row bg-surface-highest px-4 py-2.5 text-[15px] font-medium shadow-2xl">{dragging.text}</div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

export default DragLayer
