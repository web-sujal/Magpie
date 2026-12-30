import { generateKeyBetween } from 'fractional-indexing'
import { addDays, dayOf, type Day } from '@/domain/dates/dates'
import { timeOf } from '@/domain/dates/time'
import { byPosition, groupByHeadings, keyAtEnd, placeManyAt, sortForDisplay } from '@/domain/order/order'
import { occurrenceId, type Projection } from '@/domain/repeat/occurrences'
import { occurrenceRows } from '@/domain/repeat/template'
import { firstOccurrence } from '@/domain/repeat/rule'
import { tidyText } from '@/domain/tasks/lines'
import { parseQuickAdd, type QuickAdd } from '@/domain/tasks/quick-add'
import { DEFAULTS, LIMITS, type Highlight, type Task } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'
import { newId } from '../ids'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { mustGet, placeFields, placeOf, tasksIn, templateOf, type Place } from './queries'

/** A stored task, or a repeat occurrence that is only projected so far. */
export type TaskRef = string | Projection

/**
 * Edits that store a projected occurrence from its series template, placed
 * after the day's open tasks. Two devices doing this make the same row.
 */
export const ensureStored = async (db: MagpieDB, ref: TaskRef): Promise<{ task: Task; edits: Edit[] }> => {
  if (typeof ref === 'string') return { task: await mustGet(db.tasks.get(ref), 'Task'), edits: [] }
  const stored = await db.tasks.get(ref.id)
  if (stored) return { task: stored, edits: [] }
  const series = await mustGet(db.series.get(ref.series_id), 'Repeat')
  const position = keyAtEnd(await tasksIn(db, { day: ref.day }))
  const edits = occurrenceRows(series, ref, position).map((row): Edit => ({ ...row, storing: true }))
  const task = { ...DEFAULTS.tasks, ...edits[0].fields, id: ref.id } as Task
  return { task, edits }
}

/** `dismissed`: phrases the user turned back into plain text while typing. */
export type TypedCtx = Ctx & { dismissed?: readonly string[] }

const parseTyped = (input: string, day: Day | null, ctx: TypedCtx, options: { stays?: boolean; editing?: boolean } = {}) => {
  const now = new Date(ctx.now ?? Date.now())
  return parseQuickAdd(input, { today: dayOf(now), now: timeOf(now), day, ...options, dismissed: ctx.dismissed })
}

/**
 * The rows of a place by position, a day's done ones among them. Repeats in `shown` that are only projected so far come
 * after the stored ones there, so they are stored in that same order: then a new row can go below any of them.
 */
const storedInOrder = async (db: MagpieDB, place: Place, shown: readonly TaskRef[]) => {
  const rows: Pick<Task, 'id' | 'position'>[] = (await tasksIn(db, place)).sort(byPosition)
  const edits: Edit[] = []
  for (const ref of shown) {
    if (typeof ref === 'string') continue
    const stored = await ensureStored(db, ref)
    if (!stored.edits.length) continue
    const position = generateKeyBetween(rows.at(-1)?.position ?? null, null)
    const [task, ...rest] = stored.edits
    edits.push({ ...task, fields: { ...task.fields, position } }, ...rest)
    rows.push({ id: stored.task.id, position })
  }
  return { rows, edits }
}

type Added = {
  first: string | null
  /** The last one that landed in the place it was typed in, not on a day named in the text. */
  lastHere: string | null
}

/** `above`: the open rows on screen from the top down to the one to add below. None: at the end. */
const addAll = async (
  db: MagpieDB,
  place: Place,
  input: string | readonly string[],
  above: readonly TaskRef[],
  ctx: TypedCtx,
): Promise<Added> => {
  const typedOn = 'day' in place ? place.day : null
  const all = [input].flat().flatMap((one) => parseTyped(one, typedOn, ctx) ?? [])
  const added: Added = { first: null, lastHere: null }
  if (!all.length) return added

  const here = typedOn ?? ''
  const keyOf = (one: QuickAdd) => one.day ?? here

  await run(
    db,
    async () => {
      const edits: Edit[] = []
      /** Free places in each day, or in the list (''), in order. */
      const spots = new Map<string, string[]>()
      for (const key of new Set(all.map(keyOf))) {
        const count = all.filter((one) => keyOf(one) === key).reduce((n, one) => n + 1 + one.also.length, 0)
        const { rows, edits: stored } = await storedInOrder(db, key ? { day: key } : place, key === here ? above : [])
        const last = above.at(-1)
        const lastId = typeof last === 'string' ? last : last?.id
        const at = key === here ? rows.findIndex((r) => r.id === lastId) : -1
        const { positions, rekeyed } = placeManyAt(rows, at < 0 ? rows.length : at + 1, count)
        edits.push(...stored, ...rekeyed.map(({ id, position }): Edit => ({ table: 'tasks', id, fields: { position } })))
        spots.set(key, positions)

        // Under a folded heading it would be hidden: open it.
        const task = at < 0 ? undefined : await db.tasks.get(rows[at].id)
        if (task?.folded) edits.push({ table: 'tasks', id: task.id, fields: { folded: false } })
      }

      for (const one of all) {
        const { text, kind, day, time, also, repeat } = one
        for (const at_time of [time, ...also]) {
          const position = spots.get(keyOf(one))!.shift()!
          const base = { ...placeFields(day ? { day } : place), position, text, kind, at_time }
          const seriesId = repeat && day ? newId() : null
          const occurrence_on = repeat && day ? firstOccurrence(repeat.rule, day) : null
          const id = seriesId ? occurrenceId(seriesId, occurrence_on!) : newId()
          added.first ??= id
          if (keyOf(one) === here) added.lastHere = id
          if (seriesId)
            edits.push({
              table: 'series',
              id: seriesId,
              fields: { ...repeat, starts_on: occurrence_on, text, highlight: null, notes: '', at_time },
            })
          edits.push({ table: 'tasks', id, fields: seriesId ? { ...base, series_id: seriesId, occurrence_on } : base })
        }
      }
      return edits
    },
    { ...ctx, label: 'Add' },
  )
  return added
}

/**
 * Add what was typed: a task, a heading ("# "), or a repeating task ("… every
 * weekend"). A typed date wins over the place it was typed in, and a repeat
 * starts on its first real day. "8am and 8pm" makes one task for each time.
 * Several inputs are added in their order, as one change to undo. Returns the first one's id.
 */
export const addTask = async (db: MagpieDB, place: Place, input: string | readonly string[], ctx: TypedCtx = {}) =>
  (await addAll(db, place, input, [], ctx)).first

/** The same, but right below the last of `above`: the open rows on screen, from the top down to that one. */
export const addTaskBelow = (
  db: MagpieDB,
  place: Place,
  above: readonly TaskRef[],
  input: string | readonly string[],
  ctx: TypedCtx = {},
) => addAll(db, place, input, above, ctx)

/**
 * Save an edited name. A date, time or repeat typed into it works as it does when
 * adding. A task that already repeats keeps its repeat, and only this one moves.
 */
export const renameTask = (db: MagpieDB, ref: TaskRef, input: string, ctx: TypedCtx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const plain = tidyText(input)
      if (!plain) return []
      const parsed =
        task.kind === 'task'
          ? parseTyped(input, task.series_id ? null : task.scheduled_on, ctx, { stays: task.scheduled_on !== null, editing: true })
          : null
      if (parsed?.kind !== 'task') return [...edits, { table: 'tasks', id: task.id, fields: { text: plain } }]

      const { text, day, time, repeat } = parsed
      const fields: Record<string, unknown> = time ? { text, at_time: time } : { text }
      if (day && day !== task.scheduled_on)
        Object.assign(fields, placeFields({ day }), { position: keyAtEnd(await tasksIn(db, { day })), rolled_from: null })
      if (!repeat || !day) return [...edits, { table: 'tasks', id: task.id, fields }]
      const seriesId = newId()
      const occurrence_on = firstOccurrence(repeat.rule, day)
      return [
        ...edits,
        {
          table: 'series',
          id: seriesId,
          fields: {
            ...repeat,
            starts_on: occurrence_on,
            text,
            highlight: task.highlight,
            notes: task.notes,
            at_time: time ?? task.at_time ?? null,
            ...(await templateOf(db, task.id)),
          },
        },
        { table: 'tasks', id: task.id, fields: { ...fields, series_id: seriesId, occurrence_on } },
      ]
    },
    { ...ctx, label: 'Edit' },
  )

export type TaskPatch = Partial<{ text: string; notes: string; highlight: Highlight | null }>

export const updateTask = (db: MagpieDB, ref: TaskRef, patch: TaskPatch, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { edits } = await ensureStored(db, ref)
      const fields: Record<string, unknown> = { ...patch }
      if (typeof patch.text === 'string') fields.text = tidyText(patch.text)
      if (typeof patch.notes === 'string') fields.notes = patch.notes.slice(0, LIMITS.notes)
      return [...edits, { table: 'tasks', id: typeof ref === 'string' ? ref : ref.id, fields }]
    },
    { ...ctx, label: 'Edit' },
  )

/** The task keeps its position, so reopening puts it back where it was. Headings cannot be completed. */
export const setDone = (db: MagpieDB, ref: TaskRef, done: boolean, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      if (task.kind === 'heading') return []
      return [...edits, { table: 'tasks', id: task.id, fields: { done_at: done ? isoAt(ctx) : null } }]
    },
    { ...ctx, label: done ? 'Complete' : 'Reopen' },
  )

export const deleteTask = (db: MagpieDB, ref: TaskRef, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      return [...edits, { table: 'tasks', id: task.id, fields: { deleted_at: isoAt(ctx) } }]
    },
    { ...ctx, label: 'Delete' },
  )

export const toggleFold = (db: MagpieDB, id: string, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const task = await mustGet(db.tasks.get(id), 'Heading')
      return task.kind === 'heading' ? [{ table: 'tasks', id, fields: { folded: !task.folded } }] : []
    },
    { ...ctx, label: 'Fold' },
  )

/** Folds or unfolds these headings, as one step to undo. */
export const foldAll = (db: MagpieDB, ids: readonly string[], folded: boolean, ctx: Ctx = {}) =>
  run(
    db,
    async () =>
      (await db.tasks.bulkGet([...ids])).flatMap((t): Edit[] =>
        t?.kind === 'heading' && t.folded !== folded ? [{ table: 'tasks', id: t.id, fields: { folded } }] : [],
      ),
    { ...ctx, label: folded ? 'Fold all' : 'Unfold all' },
  )

/**
 * Move a task to `index` among the tasks of `to` that keep their place (counted without it).
 * A folded heading moves with its tasks. Moving a repeat keeps it in its series.
 * Moving into a folded group opens it. On another day or list it was put there
 * on purpose, so it no longer says which day it was left from.
 */
export const moveTask = (db: MagpieDB, ref: TaskRef, to: Place, index: number, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const fromRows = await tasksIn(db, placeOf(task))
      const moving =
        task.kind === 'heading' && task.folded
          ? (groupByHeadings(sortForDisplay(fromRows).open).find((g) => g.heading?.id === task.id)?.tasks ?? [])
          : []
      const left = 'day' in to && to.day === task.scheduled_on ? {} : { rolled_from: null }
      const ids = new Set([task.id, ...moving.map((t) => t.id)])
      const others = sortForDisplay((await tasksIn(db, to)).filter((t) => !ids.has(t.id))).open.sort(byPosition)
      const { positions, rekeyed } = placeManyAt(others, index, ids.size)

      const out: Edit[] = [...edits]
      for (const r of rekeyed) out.push({ table: 'tasks', id: r.id, fields: { position: r.position } })
      ;[task, ...moving].forEach((t, i) =>
        out.push({ table: 'tasks', id: t.id, fields: { ...placeFields(to), ...left, position: positions[i] } }),
      )

      // Dropped under a folded heading: open it so the task is not hidden.
      const above = others[index - 1]
      const owner = above && groupByHeadings([...others.slice(0, index)]).at(-1)?.heading
      if (owner?.folded && task.kind !== 'heading') out.push({ table: 'tasks', id: owner.id, fields: { folded: false } })
      return out
    },
    { ...ctx, label: 'Move' },
  )

/** Shift+H / Shift+L: send to the previous or next day, at the end of its open tasks. */
export const sendToDay = (db: MagpieDB, ref: TaskRef, day: Day, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const rows = (await tasksIn(db, { day })).filter((t) => t.id !== task.id)
      return [...edits, { table: 'tasks', id: task.id, fields: { ...placeFields({ day }), rolled_from: null, position: keyAtEnd(rows) } }]
    },
    { ...ctx, label: 'Move' },
  )

export const shiftDay = (task: Pick<Task, 'scheduled_on'>, delta: number): Day | null =>
  task.scheduled_on ? addDays(task.scheduled_on, delta) : null
