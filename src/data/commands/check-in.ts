import { missedAfter } from '@/domain/check-in/check-in'
import { dayOf } from '@/domain/dates/dates'
import { keyAfterLastOpen } from '@/domain/order/order'
import type { MagpieDB } from '../db'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { placeFields, tasksIn, type Place } from './queries'
import { ensureStored, type TaskRef } from './tasks'

/**
 * Decide on tasks in Check-in: move them all to a day or list, or drop them. One step to undo.
 * They stop counting as stuck until they are missed again.
 */
export const decide = (db: MagpieDB, refs: readonly TaskRef[], to: Place | 'drop', ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const today = dayOf(new Date(ctx.now ?? Date.now()))
      const there = to === 'drop' ? [] : await tasksIn(db, to)
      const out: Edit[] = []
      for (const ref of refs) {
        const { task, edits } = await ensureStored(db, ref)
        out.push(...edits)
        if (to === 'drop') {
          out.push({ table: 'tasks', id: task.id, fields: { deleted_at: isoAt(ctx) } })
          continue
        }
        const place = placeFields(to)
        const stays = task.scheduled_on === place.scheduled_on && task.list_id === place.list_id
        const missed = missedAfter(task, place.scheduled_on, today) ?? task.missed_on
        const settled_at_miss = missed?.length ?? null
        if (stays) {
          out.push({ table: 'tasks', id: task.id, fields: { settled_at_miss } })
          continue
        }
        const position = keyAfterLastOpen(there)
        there.push({ ...task, position })
        out.push({ table: 'tasks', id: task.id, fields: { ...place, position, rolled_from: null, settled_at_miss } })
      }
      return out
    },
    { ...ctx, label: to === 'drop' ? 'Drop' : 'Move' },
  )
