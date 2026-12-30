import type { TaskRef } from '@/data/commands/tasks'
import { useBoardStore } from '@/features/keyboard/hooks/useBoard'
import { useUI, type Selection } from '@/features/shell/store'
import { placeKey } from './drop'

const columnOf = ({ place }: Selection) => useBoardStore.getState().columns[placeKey(place)]

/** The rows on screen that keep their place, from the top down to this one. */
export const rowsDownTo = (at: Selection): TaskRef[] => {
  const open = columnOf(at)?.items.filter((i) => i.placed) ?? []
  const index = open.findIndex((i) => i.key === at.key)
  // Just added, so not on screen yet: it is stored, and that is enough to find it.
  return index < 0 ? [at.ref] : open.slice(0, index + 1).map((i) => i.ref)
}

/** Start adding below a task: a field right under it, or the composer on the phone. False for a day's done one. */
export const startBelow = ({ key, ref, place }: Selection) => {
  if (columnOf({ key, ref, place })?.items.find((i) => i.key === key)?.placed !== true) return false
  const field = document.getElementById('day' in place ? `add-${place.day}` : `add-${place.listId}`)
  useUI.getState().set({ below: { key, ref, place, trail: [key] }, adding: field ? null : place, selection: null, editing: null })
  return true
}
