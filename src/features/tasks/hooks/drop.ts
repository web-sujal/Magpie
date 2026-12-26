import type { ReactNode } from 'react'
import type { Place } from '@/data/commands/queries'

export const placeKey = (place: Place) => ('day' in place ? `day:${place.day}` : `list:${place.listId}`)

export type DragData = { kind: 'task'; place: Place; index: number }
export type DropData = { kind: 'container'; place: Place; size: number; /** A day in the phone's week strip. */ week?: boolean }

/** A Someday list or tab, being dragged or dropped on. Each knows by itself what a drop does. */
export type ArrangeData = {
  kind: 'list' | 'tab'
  id: string
  index: number
  /** The tab a list is in. */
  tab?: string
  /** A tab whose lists are on show: a list dragged from there is already in it. */
  open?: boolean
  /** How it looks in the hand; `small` while over somewhere it would go into. */
  lifted?: (small: boolean) => ReactNode
  /** Save the drop. True when it went somewhere else, so it need not settle where it came from. */
  land?: (over: ArrangeData) => boolean
  /** Held and let go in place. */
  still?: () => void
}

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
