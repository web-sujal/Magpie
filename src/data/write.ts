import { missedAfter } from '@/domain/check-in/check-in'
import { dayOf, type Day } from '@/domain/dates/dates'
import { formatClock, newDeviceId, tick, type ClockState } from '@/domain/sync/clock'
import { DEFAULTS, type TableName, type Task } from '@/domain/tasks/types'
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

/** The missed days after a task leaves its day, or null when nothing was missed. A weekly goal was never promised for a day. */
export const missedDays = async (db: MagpieDB, task: Task, to: Day | null, today: Day) => {
  const series = task.series_id ? await db.series.get(task.series_id) : undefined
  return series?.rule.times ? null : missedAfter(task, to, today)
}

/** Taking an open task off a day it was promised for is remembered with the move itself, so undo and sync carry it too. */
const withMissedDay = async (db: MagpieDB, edit: Edit, existing: unknown, today: Day): Promise<Edit['fields']> => {
  if (edit.table !== 'tasks' || !existing || !('scheduled_on' in edit.fields)) return edit.fields
  const missed_on = await missedDays(db, existing as Task, edit.fields.scheduled_on as Day | null, today)
  return missed_on ? { ...edit.fields, missed_on } : edit.fields
}

/**
 * Save edits to the device copy and the outbox in one transaction (the
 * transactional outbox), stamping each field with a fresh clock.
 * Returns the edits that undo them, newest last-applied first.
 * `byUser`: a real change, not an undo, so days it misses are remembered.
 */
export const applyEdits = async (db: MagpieDB, edits: readonly Edit[], now = Date.now(), byUser = false): Promise<Edit[]> => {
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
      const fields = byUser ? await withMissedDay(db, edit, existing, dayOf(new Date(now))) : edit.fields

      const clocks: Record<string, string> = {}
      for (const field of Object.keys(fields)) clocks[field] = stamp

      if (existing) {
        const before: Record<string, unknown> = {}
        for (const field of Object.keys(fields)) before[field] = existing[field] ?? null
        inverse.push({ table: edit.table, id: edit.id, fields: before })
        await store.put({ ...existing, ...fields, clocks: { ...existing.clocks, ...clocks }, updated_at: iso })
      } else {
        // Undoing a create is a delete; the row stays so the delete can sync.
        if (!edit.storing) inverse.push({ table: edit.table, id: edit.id, fields: { deleted_at: iso } })
        await store.put({
          ...DEFAULTS[edit.table],
          ...fields,
          id: edit.id,
          created_at: iso,
          updated_at: iso,
          deleted_at: (fields.deleted_at as string | null | undefined) ?? null,
          clocks,
        })
      }

      const key = `${edit.table}:${edit.id}`
      const queued = await db.outbox.get(key)
      const entry: OutboxEntry = queued
        ? { ...queued, fields: { ...queued.fields, ...fields }, clocks: { ...queued.clocks, ...clocks }, seq: queued.seq + 1 }
        : { key, table: edit.table, id: edit.id, fields: { ...fields }, clocks, seq: 1 }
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
  const inverse = await db.transaction('rw', ALL_STORES as unknown as string[], async () => applyEdits(db, await plan(), options.now, true))
  options.undo?.push(options.label ?? 'Change', inverse)
  return inverse
}
