'use client'

import { useDroppable } from '@dnd-kit/core'
import type { Place } from '@/data/commands/queries'
import { placeKey, type DropData } from './drop'

/** Make a whole column, list or day chip accept dropped tasks. */
export const useDropTarget = (place: Place, size: number) => {
  const data: DropData = { kind: 'container', place, size }
  return useDroppable({ id: `drop:${placeKey(place)}`, data })
}
