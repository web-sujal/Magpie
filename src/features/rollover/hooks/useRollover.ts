'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Day } from '@/domain/dates/dates'
import { db, undo } from '@/data'
import { moveLeftBehindToSomeday, needsWelcomeBack, rollover } from '@/data/commands/rollover'
import { addList, ensureSomeday, LATER_LIST_ID } from '@/data/commands/someday'
import { byPosition } from '@/domain/order/order'

const LATER = 'Later'

/** The Someday list "start fresh" moves things to: "Later" in the first tab, made if missing. */
const laterList = async () => {
  await ensureSomeday(db)
  const tab = (await db.tabs.toArray()).filter((t) => !t.deleted_at).sort(byPosition)[0]
  const existing = (await db.lists.where('tab_id').equals(tab.id).toArray()).find((l) => !l.deleted_at && l.name === LATER)
  if (existing) return existing.id
  const known = await db.lists.get(LATER_LIST_ID)
  // The fixed id is taken by a deleted "Later" (or one in another tab): make a fresh one.
  return addList(db, tab.id, LATER, known ? {} : { id: LATER_LIST_ID })
}

/**
 * On open and whenever the day changes: roll unfinished tasks onto today, or,
 * after several days away, ask first. `beforeRun` lets sync pull first.
 */
export const useRollover = (today: Day, beforeRun?: () => Promise<void>) => {
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      await beforeRun?.().catch(() => undefined)
      if (cancelled) return
      if (await needsWelcomeBack(db, today)) setAsking(true)
      else await rollover(db, today)
    })()
    return () => {
      cancelled = true
    }
  }, [today, beforeRun])

  const keep = useCallback(async () => {
    setAsking(false)
    await rollover(db, today)
  }, [today])

  const startFresh = useCallback(async () => {
    setAsking(false)
    await moveLeftBehindToSomeday(db, today, await laterList(), { undo })
  }, [today])

  return { asking, keep, startFresh }
}
