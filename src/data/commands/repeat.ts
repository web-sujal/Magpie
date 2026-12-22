import { addDays } from '@/domain/dates/dates'
import type { Time } from '@/domain/dates/time'
import type { RepeatRule } from '@/domain/repeat/rule'
import type { Series, Task } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'
import { newId } from '../ids'
import { run, type Edit } from '../write'
import { isoAt, type Ctx } from './context'
import { mustGet } from './queries'
import { ensureStored, type TaskRef } from './tasks'

/**
 * "This and later": end the old series the day before this occurrence and
 * start a new one from it. The first occurrence just edits the series.
 */
const splitFrom = (
  series: Series,
  task: Task,
  changes: Partial<Pick<Series, 'rule' | 'text' | 'highlight' | 'notes' | 'at_time'>>,
): Edit[] => {
  const day = task.occurrence_on!
  if (day <= series.starts_on) return [{ table: 'series', id: series.id, fields: changes }]
  const id = newId()
  return [
    { table: 'series', id: series.id, fields: { ends_on: addDays(day, -1) } },
    {
      table: 'series',
      id,
      fields: {
        rule: changes.rule ?? series.rule,
        starts_on: day,
        ends_on: series.ends_on,
        text: changes.text ?? series.text,
        highlight: changes.highlight === undefined ? series.highlight : changes.highlight,
        notes: changes.notes ?? series.notes,
        at_time: changes.at_time === undefined ? (series.at_time ?? null) : changes.at_time,
      },
    },
    // The occurrence moves to the new series; keep the old key taken so the old series does not regenerate it.
    { table: 'tasks', id: task.id, fields: { series_id: id } },
  ]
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
        return [
          ...edits,
          {
            table: 'series',
            id,
            fields: {
              rule,
              starts_on: task.scheduled_on,
              ends_on: null,
              text: task.text,
              highlight: task.highlight,
              notes: task.notes,
              at_time: task.at_time ?? null,
            },
          },
          { table: 'tasks', id: task.id, fields: { series_id: id, occurrence_on: task.scheduled_on } },
        ]
      }

      const series = await mustGet(db.series.get(task.series_id), 'Repeat')
      if (rule) return [...edits, ...splitFrom(series, task, { rule })]

      // Stop repeating from here: this one becomes a plain task.
      const day = task.occurrence_on ?? task.scheduled_on
      const end: Edit =
        day <= series.starts_on
          ? { table: 'series', id: series.id, fields: { deleted_at: iso } }
          : { table: 'series', id: series.id, fields: { ends_on: addDays(day, -1) } }
      return [...edits, end, { table: 'tasks', id: task.id, fields: { series_id: null, occurrence_on: null } }]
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
      return [...edits, change, ...splitFrom(series, task, { at_time: time })]
    },
    { ...ctx, label: 'Time' },
  )

/** Renaming one asks "Just this one" or "This and later ones". */
export const renameOccurrence = (db: MagpieDB, ref: TaskRef, text: string, scope: 'one' | 'later', ctx: Ctx = {}) =>
  run(
    db,
    async () => {
      const { task, edits } = await ensureStored(db, ref)
      const value = text.replace(/\s+/g, ' ').trim()
      if (!value) return []
      const rename: Edit = { table: 'tasks', id: task.id, fields: { text: value } }
      if (scope === 'one' || !task.series_id) return [...edits, rename]
      const series = await mustGet(db.series.get(task.series_id), 'Repeat')
      return [...edits, rename, ...splitFrom(series, task, { text: value })]
    },
    { ...ctx, label: 'Rename' },
  )
