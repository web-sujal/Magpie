'use client'

import { useEffect } from 'react'
import { db, undo } from '@/data'
import { addShared } from '@/data/commands/someday'
import { sharedFromHash } from '@/domain/tasks/shared'
import { useToast } from '@/features/shell/toast'
import { feedback } from '@/lib/feedback'

/** Opened from another app's Share button (`public/sw.js`): save it in its own Someday list, and say so. */
export const useShared = () => {
  useEffect(() => {
    const shared = sharedFromHash(location.hash)
    if (!shared) return
    // Cleared first, so a reload or going back never saves it twice.
    history.replaceState(history.state, '', location.pathname + location.search)
    const { show } = useToast.getState()
    addShared(db, shared, { undo }).then(
      (list) => {
        feedback('add')
        show({ message: `Saved to ${list}`, action: { label: 'Undo', run: () => void undo.undo(db) } })
      },
      () => show({ message: 'That didn’t save. Try sharing it again.' }),
    )
  }, [])
}
