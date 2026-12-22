'use client'

import { useDroppable } from '@dnd-kit/core'
import type { Place } from '@/data/commands/queries'
import { placeKey, type DragData, type DropData } from './drop'

/** Make a whole column, list or day chip accept dropped tasks. `isOver` also holds while over one of its tasks. */
export const useDropTarget = (place: Place, size: number) => {
  const data: DropData = { kind: 'container', place, size }
  const { setNodeRef, over } = useDroppable({ id: `drop:${placeKey(place)}`, data })
  const target = over?.data.current as DragData | DropData | undefined
  return { setNodeRef, isOver: !!target && placeKey(target.place) === placeKey(place) }
}
