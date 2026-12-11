import { MagpieDB } from '@/data/db'
import { UndoStack } from '@/data/undo'

let n = 0

/** A fresh, empty device database (fake IndexedDB) and undo stack per test. */
export const freshDb = () => {
  const db = new MagpieDB(`test-${++n}-${Math.random().toString(36).slice(2)}`)
  const undo = new UndoStack()
  return { db, undo }
}

/** A fixed moment: Sat 12 Dec 2026, 09:00 UTC, plus `minutes`. */
export const at = (minutes = 0) => Date.parse('2026-12-12T09:00:00.000Z') + minutes * 60_000

/** Rows without sync bookkeeping, for comparing "the same rows". */
export const plain = <T extends Record<string, unknown>>(rows: T[]) =>
  rows
    .map(({ clocks: _c, updated_at: _u, ...rest }) => rest)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
