'use client'

import { useDroppable } from '@dnd-kit/core'
import type { Place } from '@/data/commands/queries'
import { placeKey, type ArrangeData, type DragData, type DropData } from './drop'

/**
 * Make a whole column, list or day chip accept dropped tasks. `isOver` also holds while over one of its tasks.
 * `id` is for a second target with the same place on one screen: every target needs its own.
 */
export const useDropTarget = (place: Place, size: number, { id = `drop:${placeKey(place)}`, disabled = false, week = false } = {}) => {
  const data: DropData = { kind: 'container', place, size, week }
  const { setNodeRef, over } = useDroppable({ id, data, disabled })
  const target = over?.data.current as DragData | DropData | ArrangeData | undefined
  return { setNodeRef, isOver: !!target && 'place' in target && placeKey(target.place) === placeKey(place) }
}
