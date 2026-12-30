import { generateNKeysBetween } from 'fractional-indexing'
import { addDays, type Day } from '@/domain/dates/dates'
import type { Time } from '@/domain/dates/time'
import { firstOccurrence, type RepeatRule } from '@/domain/repeat/rule'
import { isCopyOf, templateRowId, type TemplateLink, type TemplateStep } from '@/domain/repeat/template'
import { LIMITS, type Series, type Task } from '@/domain/tasks/types'
import { tidyText } from '@/domain/tasks/lines'
import type { MagpieDB } from '../db'
import { newId } from '../ids'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { liveLinks, liveSteps, mustGet, templateOf } from './queries'
import { ensureStored, type TaskRef } from './tasks'

type Changes = Partial<Pick<Series, 'rule' | 'text' | 'highlight' | 'notes' | 'at_time' | 'steps' | 'links'>>

/** Days of a repeat after `day` that are already stored: ticked, moved, deleted or edited early. */
const storedAfter = async (db: MagpieDB, series: Series, day: Day) =>
  (await db.tasks.where('series_id').equals(series.id).toArray()).filter((t) => t.occurrence_on && t.occurrence_on > day)

const contentOf = ({ id: _, ...content }: TemplateStep | TemplateLink): Record<string, string> => content

/** Bring one stored day's steps or links in line with a changed template, leaving alone what was changed on that day. */
const updateRows = async (
  db: MagpieDB,
  table: 'steps' | 'links',
  taskId: string,
  before: readonly (TemplateStep | TemplateLink)[],
  after: readonly (TemplateStep | TemplateLink)[],
  iso: string,
): Promise<Edit[]> => {
  const rows = table === 'steps' ? await liveSteps(db, taskId) : await liveLinks(db, taskId)
  const copyOf = (entry: { id: string }) => rows.find((r) => isCopyOf(entry.id, taskId, r.id)) as Record<string, unknown> | undefined
  const edits: Edit[] = []
  for (const old of before) {
    const row = copyOf(old)
    if (!row) continue
    const now = after.find((entry) => entry.id === old.id)
    if (!now) edits.push({ table, id: row.id as string, fields: { deleted_at: iso } })
    else if (Object.entries(contentOf(old)).every(([field, value]) => row[field] === value))
      edits.push({ table, id: row.id as string, fields: contentOf(now) })
  }
  const added = after.filter((entry) => !before.some((old) => old.id === entry.id) && !copyOf(entry)).slice(0, LIMITS[table] - rows.length)
  const keys = generateNKeysBetween(rows.at(-1)?.position ?? null, null, added.length)
  added.forEach((entry, i) =>
    edits.push({
      table,
      id: templateRowId(taskId, entry.id),
      fields: { ...contentOf(entry), task_id: taskId, position: keys[i], ...(table === 'steps' ? { done: false } : {}) },
    }),
  )
  return edits
}

/**
 * "This and later": end the old series the day before this occurrence and
 * start a new one from it. The first occurrence just edits the series.
 * Later days that are already stored come along, deleted ones too, so the new
 * series does not make them a second time. The open ones take the change
 * wherever they still had the old value.
 * Between set days and a weekly goal occurrences mean something else, so that
 * always starts a new series.
 */
const changeLater = async (db: MagpieDB, series: Series, task: Task, changes: Changes, iso: string): Promise<Edit[]> => {
  const day = task.occurrence_on!
  const next = { ...series, ...changes }
  const turned = !next.rule.times !== !series.rule.times
  const starts_on = turned ? firstOccurrence(next.rule, task.scheduled_on ?? day) : day
  const split = turned || day > series.starts_on
  const id = split ? newId() : series.id
  const edits: Edit[] = split
    ? [
        { table: 'series', id: series.id, fields: day > series.starts_on ? { ends_on: addDays(day, -1) } : { deleted_at: iso } },
        {
          table: 'series',
          id,
          fields: {
            rule: next.rule,
            starts_on,
            ends_on: series.ends_on,
            text: next.text,
            highlight: next.highlight,
            notes: next.notes,
            at_time: next.at_time ?? null,
            steps: next.steps ?? null,
            links: next.links ?? null,
          },
        },
        { table: 'tasks', id: task.id, fields: { series_id: id, occurrence_on: starts_on } },
      ]
    : [{ table: 'series', id, fields: changes }]

  for (const later of await storedAfter(db, series, day)) {
    const fields: Record<string, unknown> = split ? { series_id: id } : {}
    const open = !later.deleted_at && !later.done_at
    if (open)
      for (const field of ['text', 'highlight', 'notes', 'at_time'] as const)
        if (field in changes && (later[field] ?? null) === (series[field] ?? null)) fields[field] = changes[field]
    if (Object.keys(fields).length) edits.push({ table: 'tasks', id: later.id, fields })
    if (open && changes.steps) edits.push(...(await updateRows(db, 'steps', later.id, series.steps ?? [], changes.steps, iso)))
    if (open && changes.links) edits.push(...(await updateRows(db, 'links', later.id, series.links ?? [], changes.links, iso)))
  }
  return edits
}

/**
 * Set, change or remove a repeat. Changing affects this one and later ones.
 * Someday tasks cannot repeat until they are put on a day.
 */
export const setRepeat = (db: MagpieDB, ref: TaskRef, rule: RepeatRule | null, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      if (!task.scheduled_on) return []
      const iso = isoAt(ctx)

      if (!task.series_id) {
        if (!rule) return []
        const id = newId()
        const occurrence_on = firstOccurrence(rule, task.scheduled_on)
        return [
          ...edits,
          {
            table: 'series',
            id,
            fields: {
              rule,
              starts_on: occurrence_on,
              ends_on: null,
              text: task.text,
              highlight: task.highlight,
              notes: task.notes,
              at_time: task.at_time ?? null,
              ...(await templateOf(db, task.id)),
            },
          },
          { table: 'tasks', id: task.id, fields: { series_id: id, occurrence_on } },
        ]
      }

      const series = await mustGet(db.series.get(task.series_id), 'Repeat')
      if (rule) return [...edits, ...(await changeLater(db, series, task, { rule }, iso))]

      // Stop repeating from here: this one becomes a plain task, and so do later days that were already stored.
      const day = task.occurrence_on ?? task.scheduled_on
      const end: Edit =
        day <= series.starts_on
          ? { table: 'series', id: series.id, fields: { deleted_at: iso } }
          : { table: 'series', id: series.id, fields: { ends_on: addDays(day, -1) } }
      const later = (await storedAfter(db, series, day)).filter((t) => !t.deleted_at)
      return [
        ...edits,
        end,
        ...[task, ...later].map((t): Edit => ({ table: 'tasks', id: t.id, fields: { series_id: null, occurrence_on: null } })),
      ]
    },
    { ...ctx, label: 'Repeat' },
  )

/** Set or clear the time to be reminded at. On a repeat it changes this one and later ones, as the rule does. */
export const setTime = (db: MagpieDB, ref: TaskRef, time: Time | null, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const change: Edit = { table: 'tasks', id: task.id, fields: { at_time: time } }
      if (!task.series_id) return [...edits, change]
      const series = await mustGet(db.series.get(task.series_id), 'Repeat')
      return [...edits, change, ...(await changeLater(db, series, task, { at_time: time }, isoAt(ctx)))]
    },
    { ...ctx, label: 'Time' },
  )

/** Renaming one asks "Just this one" or "This and later ones". */
export const renameOccurrence = (db: MagpieDB, ref: TaskRef, text: string, scope: 'one' | 'later', ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const value = tidyText(text)
      if (!value) return []
      const rename: Edit = { table: 'tasks', id: task.id, fields: { text: value } }
      if (scope === 'one' || !task.series_id) return [...edits, rename]
      const series = await mustGet(db.series.get(task.series_id), 'Repeat')
      return [...edits, rename, ...(await changeLater(db, series, task, { text: value }, isoAt(ctx)))]
    },
    { ...ctx, label: 'Rename' },
  )

/** Details changed on one day of a repeat. Steps and links by id, so one kept for that day only is never taken along. */
export type DetailChanges = { notes: boolean; highlight: boolean; steps: string[]; links: string[] }

/** The template with these rows as they are now: changed, added, or gone when they were removed. */
const withRows = <T extends { id: string }>(template: readonly T[], taskId: string, ids: string[], rows: readonly T[], limit: number) => {
  const next = [...template]
  for (const id of ids) {
    const at = next.findIndex((entry) => isCopyOf(entry.id, taskId, id))
    const row = rows.find((r) => r.id === id)
    if (row && at >= 0) next[at] = { ...row, id: next[at].id }
    else if (row) next.push(row)
    else if (at >= 0) next.splice(at, 1)
  }
  return next.slice(0, limit)
}

/** "This and later ones" for details already changed on this one. */
export const carryForward = (db: MagpieDB, ref: TaskRef, what: DetailChanges, ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      if (!task.series_id) return []
      const series = await mustGet(db.series.get(task.series_id), 'Repeat')
      const here = await templateOf(db, task.id)
      const changes: Changes = {
        ...(what.notes ? { notes: task.notes } : {}),
        ...(what.highlight ? { highlight: task.highlight } : {}),
        ...(what.steps.length ? { steps: withRows(series.steps ?? [], task.id, what.steps, here.steps, LIMITS.steps) } : {}),
        ...(what.links.length ? { links: withRows(series.links ?? [], task.id, what.links, here.links, LIMITS.links) } : {}),
      }
      return Object.keys(changes).length ? [...edits, ...(await changeLater(db, series, task, changes, isoAt(ctx)))] : []
    },
    { ...ctx, label: 'Change later ones' },
  )
