import type { Place } from '@/data/commands/queries'

export const placeKey = (place: Place) => ('day' in place ? `day:${place.day}` : `list:${place.listId}`)

export type DragData = { kind: 'task'; place: Place; index: number }
export type DropData = { kind: 'container'; place: Place; size: number; /** A day in the phone's week strip. */ week?: boolean }

/**
 * Where a dragged task lands, as an index among the target's open tasks with
 * the dragged one left out. Dropped on a task: take its slot. Dropped on the
 * column or list itself: go to the end.
 */
export const dropIndex = (active: DragData, over: DragData | DropData): { place: Place; index: number } => {
  if (over.kind === 'container') {
    const same = placeKey(over.place) === placeKey(active.place)
    return { place: over.place, index: same ? over.size - 1 : over.size }
  }
  return { place: over.place, index: over.index }
}
