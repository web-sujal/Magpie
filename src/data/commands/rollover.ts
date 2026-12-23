import type { Day } from '@/domain/dates/dates'
import { missedToKeep, replacedRepeats, takenKey } from '@/domain/repeat/occurrences'
import { beenAway, leftBehind, planMoveToSomeday, planRollover, type Move } from '@/domain/rollover/rollover'
import { occurrenceRows } from '@/domain/repeat/template'
import { DEFAULTS, type Task } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'
import { run, type Edit } from '../write'
import type { Ctx } from './context'
import { tasksInList } from './queries'

const takenOccurrences = async (db: MagpieDB) => {
  const rows = await db.tasks.filter((t) => t.series_id !== null && t.occurrence_on !== null).toArray()
  return new Set(rows.map((t) => takenKey(t.series_id!, t.occurrence_on!)))
}

const asEdit = ({ id, ...fields }: Move): Edit => ({ table: 'tasks', id, fields })

/**
 * Everything unfinished from past days that should still be done, and the edits
 * that store the missed repeats among it. A repeat counts once at most.
 */
const unfinished = async (db: MagpieDB, today: Day): Promise<{ rows: Task[]; edits: Edit[] }> => {
  const series = await db.series.toArray()
  const past = (await db.tasks.where('scheduled_on').below(today).toArray()).filter((t) => !t.deleted_at && !t.done_at)
  const missed = missedToKeep(series, today, await takenOccurrences(db)).map((p) => {
    const edits = occurrenceRows(
      series.find((s) => s.id === p.series_id)!,
      p.id,
      p.occurrence_on,
      'a0',
    )
    return { row: { ...DEFAULTS.tasks, ...edits[0].fields, id: p.id } as Task, edits }
  })
  const rows = [...past, ...missed.map((m) => m.row)]
  const replaced = replacedRepeats(rows, series, today)
  return {
    rows: rows.filter((r) => !replaced.has(r.id)),
    edits: missed.filter((m) => !replaced.has(m.row.id)).flatMap((m) => m.edits.map((e): Edit => ({ ...e, storing: true }))),
  }
}

/** Does opening the app today need to ask "Want to start fresh?" first? */
export const needsWelcomeBack = async (db: MagpieDB, today: Day) => {
  const last = (await db.getMeta('lastOpened')) ?? null
  if (!beenAway(last, today)) return false
  return leftBehind((await unfinished(db, today)).rows, today).length > 0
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
      const { rows, edits } = await unfinished(db, today)
      const todayRows = (await db.tasks.where('scheduled_on').equals(today).toArray()).filter((t) => !t.deleted_at)
      const moves = planRollover([...rows, ...todayRows], today)
      moved = moves.length
      return [...edits, ...moves.map(asEdit)]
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
      const { rows, edits } = await unfinished(db, today)
      const moves = planMoveToSomeday(rows, today, listId, await tasksInList(db, listId))
      return [...edits, ...moves.map(asEdit)]
    },
    { ...ctx, label: 'Move to Someday' },
  )
  await db.setMeta('lastOpened', today)
}
