import { isDay } from '@/domain/dates/dates'
import { isTime } from '@/domain/dates/time'
import { safeUrl } from '@/domain/tasks/links'
import { HIGHLIGHTS, TABLES, type TableName } from '@/domain/tasks/types'

/** One row of a backup: its id, its fields, and whether it was deleted when the file was made. */
export type BackupRow = { id: string; fields: Record<string, unknown>; deleted: boolean }
export type Backup = { tables: Record<TableName, BackupRow[]>; unreadable: number }

type Check = (v: unknown) => boolean
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const text: Check = (v) => typeof v === 'string'
const flag: Check = (v) => typeof v === 'boolean'
const uuid: Check = (v) => typeof v === 'string' && UUID.test(v)
const day: Check = isDay
const time: Check = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const orNull =
  (check: Check): Check =>
  (v) =>
    v === null || check(v)
const highlight = orNull((v) => (HIGHLIGHTS as readonly unknown[]).includes(v))
const rule: Check = (v) => {
  if (typeof v !== 'object' || v === null) return false
  const { freq, interval, weekdays, times } = v as Record<string, unknown>
  return (
    ['day', 'week', 'month', 'year'].includes(freq as string) &&
    Number.isInteger(interval) &&
    (times === undefined || (Number.isInteger(times) && Number(times) >= 1 && Number(times) <= 7)) &&
    (weekdays === undefined ||
      (Array.isArray(weekdays) && weekdays.every((d) => ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].includes(d as string))))
  )
}

const each =
  (check: (entry: Record<string, unknown>) => boolean): Check =>
  (v) =>
    Array.isArray(v) && v.every((entry) => typeof entry === 'object' && entry !== null && uuid(entry.id) && check(entry))
const link: Check = (v) => typeof v === 'string' && safeUrl(v) !== null

/** The fields kept from each table. Anything else in the file, such as whose it was, is left out. */
const SHAPE: Record<TableName, Record<string, Check>> = {
  tabs: { name: text, position: text },
  lists: { tab_id: uuid, name: text, position: text },
  series: {
    rule,
    starts_on: day,
    ends_on: orNull(day),
    text,
    highlight,
    notes: text,
    at_time: orNull(isTime),
    steps: orNull(each((s) => text(s.text))),
    links: orNull(each((l) => link(l.url) && text(l.label))),
  },
  tasks: {
    kind: (v) => v === 'task' || v === 'heading',
    text,
    scheduled_on: orNull(day),
    list_id: orNull(uuid),
    position: text,
    done_at: orNull(time),
    highlight,
    notes: text,
    folded: flag,
    series_id: orNull(uuid),
    occurrence_on: orNull(day),
    rolled_from: orNull(day),
    at_time: orNull(isTime),
    missed_on: orNull((v) => Array.isArray(v) && v.every(isDay)),
    settled_at_miss: orNull(Number.isInteger),
  },
  steps: { task_id: uuid, text, done: flag, position: text },
  links: { task_id: uuid, url: link, label: text, position: text },
  settings: { key: text, value: () => true },
}

const LATER_FIELDS = new Set(['at_time', 'steps', 'links', 'missed_on', 'settled_at_miss'])

const readRow = (table: TableName, raw: unknown): BackupRow | null => {
  if (typeof raw !== 'object' || raw === null) return null
  const row = raw as Record<string, unknown>
  if (!uuid(row.id)) return null
  const fields: Record<string, unknown> = {}
  for (const [name, check] of Object.entries(SHAPE[table])) {
    // Older files have no times, no missed days, and no steps or links on their repeats.
    const value = LATER_FIELDS.has(name) ? (row[name] ?? null) : row[name]
    if (!check(value)) return null
    fields[name] = value
  }
  // A task lives on a day or in a list, never both.
  if (table === 'tasks' && (fields.scheduled_on === null) === (fields.list_id === null)) return null
  return { id: row.id as string, fields, deleted: row.deleted_at !== null && row.deleted_at !== undefined }
}

/** Read a file made by "Download everything". Null when it is not one. Rows that make no sense are counted and left out. */
export const parseBackup = (file: string): Backup | null => {
  let data: Record<string, unknown>
  try {
    data = JSON.parse(file)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null || !TABLES.every((t) => Array.isArray(data[t]))) return null
  let unreadable = 0
  const tables = Object.fromEntries(
    TABLES.map((table) => {
      const rows = (data[table] as unknown[]).map((raw) => readRow(table, raw))
      unreadable += rows.filter((r) => r === null).length
      return [table, rows.filter((r) => r !== null)]
    }),
  ) as Backup['tables']
  return { tables, unreadable }
}
