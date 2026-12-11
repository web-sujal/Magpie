import type { Day } from '@/domain/dates/dates'
import { missedToKeep, takenKey } from '@/domain/repeat/occurrences'
import { beenAway, leftBehind, planMoveToSomeday, planRollover } from '@/domain/rollover/rollover'
import type { Task } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'
import { run, type Edit } from '../write'
import type { Ctx } from './context'
import { tasksInList } from './queries'

const takenOccurrences = async (db: MagpieDB) => {
  const rows = await db.tasks.filter((t) => t.series_id !== null && t.occurrence_on !== null).toArray()
  return new Set(rows.map((t) => takenKey(t.series_id!, t.occurrence_on!)))
}

/** Missed repeats worth keeping, as new rows on the day they were due. */
const missedRows = async (db: MagpieDB, today: Day): Promise<{ rows: Task[]; edits: Edit[] }> => {
  const series = (await db.series.toArray()).filter((s) => !s.deleted_at)
  const keep = missedToKeep(series, today, await takenOccurrences(db))
  const rows: Task[] = []
  const edits: Edit[] = []
  for (const p of keep) {
    const s = series.find((x) => x.id === p.series_id)!
    const fields = {
      kind: 'task' as const,
      text: s.text,
      highlight: s.highlight,
      notes: s.notes,
      scheduled_on: p.occurrence_on,
      list_id: null,
      position: 'a0',
      series_id: s.id,
      occurrence_on: p.occurrence_on,
    }
    rows.push({ ...fields, id: p.id, done_at: null, deleted_at: null, rolled_from: null, folded: false } as Task)
    edits.push({ table: 'tasks', id: p.id, fields })
  }
  return { rows, edits }
}

const pastOpen = async (db: MagpieDB, today: Day) =>
  (await db.tasks.where('scheduled_on').below(today).toArray()).filter((t) => !t.deleted_at && !t.done_at)

/** Does opening the app today need to ask "Want to start fresh?" first? */
export const needsWelcomeBack = async (db: MagpieDB, today: Day) => {
  const last = (await db.getMeta('lastOpened')) ?? null
  if (!beenAway(last, today)) return false
  const { rows } = await missedRows(db, today)
  return leftBehind([...(await pastOpen(db, today)), ...rows], today).length > 0
}

/**
 * Roll unfinished past tasks onto today. Safe to run any number of times, on
 * any device: the plan is the same for the same rows. Not undoable.
 */
export const rollover = async (db: MagpieDB, today: Day, ctx: Ctx = {}) => {
  let moved = 0
  await run(
    db,
    async () => {
      const missed = await missedRows(db, today)
      const todayRows = (await db.tasks.where('scheduled_on').equals(today).toArray()).filter((t) => !t.deleted_at)
      const moves = planRollover([...(await pastOpen(db, today)), ...missed.rows, ...todayRows], today)
      moved = moves.length
      const created = new Map(missed.edits.map((e) => [e.id, e]))
      return [
        ...moves.map((m): Edit => {
          const base = created.get(m.id)
          const move = { scheduled_on: m.scheduled_on, position: m.position, rolled_from: m.rolled_from }
          return { table: 'tasks', id: m.id, fields: base ? { ...base.fields, ...move } : move }
        }),
      ]
    },
    { now: ctx.now },
  )
  await db.setMeta('lastOpened', today)
  return moved
}

/** "Start fresh": move what was left behind to the end of a Someday list. Undoable. */
export const moveLeftBehindToSomeday = async (db: MagpieDB, today: Day, listId: string, ctx: Ctx = {}) => {
  await run(
    db,
    async () => {
      const missed = await missedRows(db, today)
      const moves = planMoveToSomeday([...(await pastOpen(db, today)), ...missed.rows], today, listId, await tasksInList(db, listId))
      const created = new Map(missed.edits.map((e) => [e.id, e]))
      return moves.map((m): Edit => {
        const move = { scheduled_on: null, list_id: m.list_id, position: m.position, rolled_from: null }
        const base = created.get(m.id)
        return { table: 'tasks', id: m.id, fields: base ? { ...base.fields, ...move } : move }
      })
    },
    { ...ctx, label: 'Move to Someday' },
  )
  await db.setMeta('lastOpened', today)
}
