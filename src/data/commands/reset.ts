import type { MagpieDB } from '../db'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { starterSomeday } from './someday'

const CONTENT = ['tasks', 'steps', 'links', 'series', 'lists', 'tabs'] as const

/**
 * Start over: delete every task, repeat, list and tab, and leave the starting
 * Someday. These are ordinary deletes, so they sync to every device and can be
 * undone. Name, photo and settings stay.
 */
export const resetAll = (db: MagpieDB, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const deleted_at = isoAt(ctx)
      const starter = starterSomeday()
      const kept = new Set(starter.map((e) => e.id))
      const edits: Edit[] = []
      for (const table of CONTENT)
        for (const row of await db.store(table).toArray())
          if (!row.deleted_at && !kept.has(row.id)) edits.push({ table, id: row.id, fields: { deleted_at } })
      return [...edits, ...starter]
    },
    { ...ctx, label: 'Reset' },
  )
