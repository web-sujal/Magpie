import { formatClock, newDeviceId, tick, type ClockState } from '@/domain/sync/clock'
import { DEFAULTS, type TableName } from '@/domain/tasks/types'
import { ALL_STORES, type MagpieDB, type OutboxEntry } from './db'

/** A change a user makes to one row: only the fields that change. */
export type Edit = {
  table: TableName
  id: string
  fields: Record<string, unknown>
  /** Only stores what was already on screen, a day of a repeat. Undo leaves it stored: deleting it would take that day away. */
  storing?: true
}

export const clockState = async (db: MagpieDB): Promise<ClockState> => {
  const saved = await db.getMeta('clock')
  if (saved) return saved
  let device = await db.getMeta('device')
  if (!device) {
    device = newDeviceId()
    await db.setMeta('device', device)
  }
  return { wall: 0, counter: 0, device }
}

/**
 * Save edits to the device copy and the outbox in one transaction (the
 * transactional outbox), stamping each field with a fresh clock.
 * Returns the edits that undo them, newest last-applied first.
 */
export const applyEdits = async (db: MagpieDB, edits: readonly Edit[], now = Date.now()): Promise<Edit[]> => {
  if (edits.length === 0) return []
  return db.transaction('rw', ALL_STORES as unknown as string[], async () => {
    let clock = await clockState(db)
    const iso = new Date(now).toISOString()
    const inverse: Edit[] = []

    for (const edit of edits) {
      clock = tick(clock, now)
      const stamp = formatClock(clock)
      const store = db.store(edit.table)
      const existing = await store.get(edit.id)

      const clocks: Record<string, string> = {}
      for (const field of Object.keys(edit.fields)) clocks[field] = stamp

      if (existing) {
        const before: Record<string, unknown> = {}
        for (const field of Object.keys(edit.fields)) before[field] = existing[field] ?? null
        inverse.push({ table: edit.table, id: edit.id, fields: before })
        await store.put({ ...existing, ...edit.fields, clocks: { ...existing.clocks, ...clocks }, updated_at: iso })
      } else {
        // Undoing a create is a delete; the row stays so the delete can sync.
        if (!edit.storing) inverse.push({ table: edit.table, id: edit.id, fields: { deleted_at: iso } })
        await store.put({
          ...DEFAULTS[edit.table],
          ...edit.fields,
          id: edit.id,
          created_at: iso,
          updated_at: iso,
          deleted_at: (edit.fields.deleted_at as string | null | undefined) ?? null,
          clocks,
        })
      }

      const key = `${edit.table}:${edit.id}`
      const queued = await db.outbox.get(key)
      const entry: OutboxEntry = queued
        ? { ...queued, fields: { ...queued.fields, ...edit.fields }, clocks: { ...queued.clocks, ...clocks }, seq: queued.seq + 1 }
        : { key, table: edit.table, id: edit.id, fields: { ...edit.fields }, clocks, seq: 1 }
      await db.outbox.put(entry)
    }

    await db.setMeta('clock', clock)
    return inverse.reverse()
  })
}

/**
 * Run a command: read what it needs and write its edits in one transaction,
 * then remember the inverse for Ctrl+Z.
 */
export const run = async (
  db: MagpieDB,
  plan: () => Promise<Edit[]>,
  options: { undo?: { push: (label: string, inverse: Edit[]) => void }; label?: string; now?: number } = {},
): Promise<Edit[]> => {
  const inverse = await db.transaction('rw', ALL_STORES as unknown as string[], async () => applyEdits(db, await plan(), options.now))
  options.undo?.push(options.label ?? 'Change', inverse)
  return inverse
}
