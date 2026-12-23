'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Day } from '@/domain/dates/dates'
import { db, undo } from '@/data'
import { moveLeftBehindToSomeday, needsWelcomeBack, rollover } from '@/data/commands/rollover'
import { laterList } from '@/data/commands/someday'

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
    await moveLeftBehindToSomeday(db, today, await laterList(db), { undo })
  }, [today])

  return { asking, keep, startFresh }
}
