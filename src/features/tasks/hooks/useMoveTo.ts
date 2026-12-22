'use client'

import { dayName } from '@/domain/dates/dates'
import type { Place } from '@/data/commands/queries'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { onScreen } from '@/features/keyboard/hooks/useBoard'
import { placeKey } from './drop'
import { useTaskActions } from './useTaskActions'

/** Move the selected task somewhere, and say so when that place is not on screen. */
export const useMoveTo = () => {
  const actions = useTaskActions()
  const today = useToday()
  const phone = usePhone()

  return async (place: Place, listName?: string) => {
    const { selection, details, set } = useUI.getState()
    if (!selection || placeKey(selection.place) === placeKey(place)) return
    const name = 'day' in place ? dayName(place.day, today) : (listName ?? 'Someday')
    if ('day' in place) await actions.toDay(selection.ref, place.day)
    else await actions.move(selection.ref, place, 0)
    const moved = { ...selection, place }
    set({ selection: phone ? null : moved, ...(details ? { details: moved } : {}) })
    if (!onScreen(placeKey(place)))
      useToast.getState().show({ message: `Moved to ${name}`, action: { label: 'Undo', run: () => void actions.undo() } })
  }
}
