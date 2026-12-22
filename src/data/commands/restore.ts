import type { Backup } from '../backup'
import type { MagpieDB } from '../db'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'

const TABLES = ['tabs', 'lists', 'series', 'tasks', 'steps', 'links', 'settings'] as const

/**
 * Bring back everything in the backup that is missing or deleted here. What is
 * here now stays exactly as it is, so an old backup never undoes newer work.
 * Ordinary edits, so it syncs and can be undone. Returns how many tasks came back.
 */
export const restoreBackup = async (db: MagpieDB, backup: Backup, ctx: Ctx = {}): Promise<number> => {
  let tasks = 0
  await run(
    db,
    async () => {
      tasks = 0
      const edits: Edit[] = []
      for (const table of TABLES) {
        const here = new Map((await db.store(table).toArray()).map((r) => [r.id, r]))
        for (const { id, fields, deleted } of backup.tables[table]) {
          const current = here.get(id)
          if (current && !current.deleted_at) continue
          if (!deleted) {
            edits.push({ table, id, fields: { ...fields, deleted_at: null } })
            if (table === 'tasks') tasks++
          } else if (!current && table === 'tasks' && fields.series_id)
            // One deleted day of a repeat. Without its row the repeat would fill that day again.
            edits.push({ table, id, fields: { ...fields, deleted_at: isoAt(ctx) } })
        }
      }
      return edits
    },
    { ...ctx, label: 'Restore' },
  )
  return tasks
}
