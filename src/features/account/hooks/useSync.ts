'use client'

import { liveQuery } from 'dexie'
import { useEffect } from 'react'
import { create } from 'zustand'
import { db } from '@/data'
import { createSyncEngine, type SyncEngine, type SyncStatus } from '@/sync/engine'
import { fetchTransport } from '@/sync/transport'

export const useSyncStatus = create<SyncStatus>(() => ({ state: 'signed-out', lastSynced: null }))

let engine: SyncEngine | null = null

/** The one engine for this tab, created on first use. */
export const syncEngine = () => (engine ??= createSyncEngine(db, fetchTransport, (s) => useSyncStatus.setState(s)))

/** Pull before rollover decides, but never hold it up for long (offline, slow network). */
export const pullFirst = async () => {
  if (!(await db.getMeta('userId'))) return
  await Promise.race([syncEngine().sync(), new Promise((r) => setTimeout(r, 4000))])
}

/**
 * Syncs while signed in: on start, shortly after each change, when the network
 * comes back, when the app comes to the front, and every minute while visible.
 */
export const useSync = () => {
  useEffect(() => {
    let stop = () => {}
    let cancelled = false
    void db.getMeta('userId').then((userId) => {
      if (!userId || cancelled) return
      const e = syncEngine()
      let debounce: ReturnType<typeof setTimeout> | undefined
      const soon = () => {
        clearTimeout(debounce)
        debounce = setTimeout(() => void e.sync(), 1500)
      }
      const now = () => void e.sync()
      const onVisible = () => document.visibilityState === 'visible' && now()
      const sub = liveQuery(() => db.outbox.count()).subscribe((n) => n > 0 && soon())
      const tick = setInterval(() => document.visibilityState === 'visible' && now(), 60_000)
      window.addEventListener('online', now)
      document.addEventListener('visibilitychange', onVisible)
      now()
      stop = () => {
        sub.unsubscribe()
        clearInterval(tick)
        clearTimeout(debounce)
        window.removeEventListener('online', now)
        document.removeEventListener('visibilitychange', onVisible)
        e.stop()
      }
    })
    return () => {
      cancelled = true
      stop()
    }
  }, [])
}
