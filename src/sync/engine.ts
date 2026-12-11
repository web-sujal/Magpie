import { observe } from '@/domain/sync/clock'
import { mergePulled, type Change } from '@/domain/sync/merge'
import { ensureSomeday } from '@/data/commands/someday'
import { ALL_STORES, type MagpieDB } from '@/data/db'
import { clockState } from '@/data/write'
import { SignedOutError, type PulledRow, type Transport } from './types'

const PUSH_BATCH = 200
const PULL_PAGE = 500

/**
 * Send one batch from the outbox. An entry leaves only when the server answered
 * for it and nothing newer was merged into it meanwhile (same `seq`). Rejected
 * changes are dropped too: the server refuses them for good, so resending would
 * block everything behind them. Returns how many were sent.
 */
export const pushOnce = async (db: MagpieDB, transport: Transport): Promise<number> => {
  const entries = await db.outbox.limit(PUSH_BATCH).toArray()
  if (entries.length === 0) return 0
  const changes: Change[] = entries.map(({ table, id, fields, clocks }) => ({ table, id, fields, clocks }))
  const result = await transport.push(changes)
  const answered = new Set([...result.accepted, ...result.rejected.map((r) => r.id)])
  for (const r of result.rejected) console.warn('Magpie: server refused a change', r)
  await db.transaction('rw', db.outbox, async () => {
    for (const sent of entries) {
      if (!answered.has(sent.id)) continue
      const now = await db.outbox.get(sent.key)
      if (now && now.seq === sent.seq) await db.outbox.delete(sent.key)
    }
  })
  return entries.length
}

export const pushAll = async (db: MagpieDB, transport: Transport) => {
  while ((await pushOnce(db, transport)) === PUSH_BATCH);
}

/**
 * Save one pulled page on top of the device copy and move the cursor, in one
 * transaction: a dropped sync resumes from the last saved page. Local edits not
 * yet confirmed keep their newer fields.
 */
export const applyPulled = async (db: MagpieDB, rows: PulledRow[], rev: number, now = Date.now()) =>
  db.transaction('rw', ALL_STORES as unknown as string[], async () => {
    let clock = await clockState(db)
    for (const { table, row } of rows) {
      const { user_id: _user, rev: _rev, ...remote } = row
      const store = db.store(table)
      const local = (await store.get(remote.id)) as typeof remote | undefined
      await store.put(mergePulled(local, remote) as never)
      for (const c of Object.values(remote.clocks ?? {})) clock = observe(clock, c, now)
    }
    await db.setMeta('clock', clock)
    await db.setMeta('cursor', rev)
  })

export const pullAll = async (db: MagpieDB, transport: Transport) => {
  let cursor = (await db.getMeta('cursor')) ?? 0
  for (;;) {
    const page = await transport.pull(cursor, PULL_PAGE)
    await applyPulled(db, page.rows, page.rev)
    cursor = page.rev
    if (!page.more) break
  }
}

export type SyncState = 'signed-out' | 'idle' | 'syncing' | 'offline' | 'error'
export type SyncStatus = { state: SyncState; lastSynced: number | null }

/**
 * Push, then pull, one run at a time. A request during a run queues one more
 * run. Failures retry with backoff (2 s doubling to 5 min, with jitter).
 */
export const createSyncEngine = (db: MagpieDB, transport: Transport, onStatus: (s: SyncStatus) => void = () => {}) => {
  let running: Promise<void> | null = null
  let again = false
  let failures = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let status: SyncStatus = { state: 'idle', lastSynced: null }
  const set = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch }
    onStatus(status)
  }

  const once = async () => {
    do {
      again = false
      await pushAll(db, transport)
      await pullAll(db, transport)
    } while (again)
    // A new device makes its starting tab only after the first pull, so it never shadows the real ones.
    await ensureSomeday(db)
  }

  const sync = (): Promise<void> => {
    if (running) {
      again = true
      return running
    }
    clearTimeout(retry)
    set({ state: 'syncing' })
    running = once()
      .then(() => {
        failures = 0
        set({ state: 'idle', lastSynced: Date.now() })
      })
      .catch((error: unknown) => {
        if (error instanceof SignedOutError) return set({ state: 'signed-out' })
        failures++
        set({ state: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error' })
        const wait = Math.min(2000 * 2 ** (failures - 1), 300_000) * (0.75 + Math.random() * 0.5)
        retry = setTimeout(() => void sync(), wait)
      })
      .finally(() => {
        running = null
      })
    return running
  }

  return {
    sync,
    status: () => status,
    stop: () => clearTimeout(retry),
  }
}

export type SyncEngine = ReturnType<typeof createSyncEngine>
