'use client'

import { useEffect } from 'react'
import { db } from '@/data'
import { getSetting, setSetting } from '@/data/commands/settings'
import { useUI, type DaysShown, type SomedaySize } from '../store'

/** Someday remembers its size, as do the view and the last tab (synced settings). */
export const usePersistedUI = () => {
  useEffect(() => {
    let ready = false
    void Promise.all([
      getSetting<DaysShown>(db, 'daysShown', 5),
      getSetting<SomedaySize>(db, 'somedaySize', 'half'),
      getSetting<string | null>(db, 'lastTab', null),
    ]).then(([daysShown, somedaySize, lastTab]) => {
      useUI.getState().set({ daysShown, somedaySize, lastTab })
      ready = true
    })
    return useUI.subscribe((s, prev) => {
      if (!ready) return
      if (s.daysShown !== prev.daysShown) void setSetting(db, 'daysShown', s.daysShown)
      if (s.somedaySize !== prev.somedaySize) void setSetting(db, 'somedaySize', s.somedaySize)
      if (s.lastTab !== prev.lastTab) void setSetting(db, 'lastTab', s.lastTab)
    })
  }, [])
}
