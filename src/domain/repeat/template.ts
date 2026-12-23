import { generateNKeysBetween } from 'fractional-indexing'
import { v5 as uuidv5 } from 'uuid'
import type { Link, Series, Step } from '../tasks/types'
import type { Projection } from './occurrences'

/** Fixed namespace so every device derives the same step and link ids. Never change it. */
const TEMPLATE_NAMESPACE = 'b3b0f8a5-2f5e-4c0b-8a5a-51f3f0c7c9d2'

/** A step or link of a repeat, copied to each of its days. */
export type TemplateStep = Pick<Step, 'id' | 'text'>
export type TemplateLink = Pick<Link, 'id' | 'url' | 'label'>

/** The id a repeat's step or link has on one of its days. */
export const templateRowId = (taskId: string, templateId: string) => uuidv5(`${taskId}:${templateId}`, TEMPLATE_NAMESPACE)

/** Is this row the day's copy of that template entry? The day it was first written on keeps the original id. */
export const isCopyOf = (templateId: string, taskId: string, rowId: string) =>
  rowId === templateId || rowId === templateRowId(taskId, templateId)

const placed = <T extends { id: string }>(entries: readonly T[], taskId: string) => {
  const keys = generateNKeysBetween(null, null, entries.length)
  return entries.map((entry, i) => ({ ...entry, id: templateRowId(taskId, entry.id), task_id: taskId, position: keys[i] }))
}

/** The steps and links one day of a repeat starts with. */
export const stepsFor = (series: Pick<Series, 'steps'>, taskId: string) =>
  placed(series.steps ?? [], taskId).map((step) => ({ ...step, done: false }))
export const linksFor = (series: Pick<Series, 'links'>, taskId: string) => placed(series.links ?? [], taskId)

type NewRow = { table: 'tasks' | 'steps' | 'links'; id: string; fields: Record<string, unknown> }

/** Everything to store for one day of a repeat: the task first, then its steps and links. */
export const occurrenceRows = (
  series: Series,
  { id: taskId, occurrence_on, day }: Omit<Projection, 'series_id'>,
  position: string,
): NewRow[] => [
  {
    table: 'tasks',
    id: taskId,
    fields: {
      kind: 'task',
      text: series.text,
      highlight: series.highlight,
      notes: series.notes,
      at_time: series.at_time ?? null,
      scheduled_on: day,
      list_id: null,
      position,
      series_id: series.id,
      occurrence_on,
    },
  },
  ...stepsFor(series, taskId).map(({ id, ...fields }): NewRow => ({ table: 'steps', id, fields })),
  ...linksFor(series, taskId).map(({ id, ...fields }): NewRow => ({ table: 'links', id, fields })),
]
