import Dexie, { type Table } from 'dexie'
import type { Day } from '@/domain/dates/dates'
import type { Link, List, Series, Setting, Step, Tab, TableName, Task } from '@/domain/tasks/types'

/** A row's unsent changes, merged per row. Removed only when the server confirms them. */
export type OutboxEntry = {
  key: string // `${table}:${id}`
  table: TableName
  id: string
  fields: Record<string, unknown>
  clocks: Record<string, string>
  /** Bumped on every merge, so a confirmation for an older snapshot keeps newer edits. */
  seq: number
}

/** Things that belong to this device only. Never synced. */
export type Meta = {
  device: string
  clock: { wall: number; counter: number; device: string }
  cursor: number
  lastOpened: Day
  userId: string
  email: string
  /** Reminders were turned on in this browser. */
  reminders: boolean
  /** The one offer to turn them on was made. */
  remindersOffered: boolean
  /** The day something was last decided in Check-in. */
  decidedOn: Day
  /** The good news Check-in last celebrated, so it is celebrated once. */
  celebrated: string
}
export type MetaRow = { key: keyof Meta; value: unknown }

export class MagpieDB extends Dexie {
  tasks!: Table<Task, string>
  steps!: Table<Step, string>
  links!: Table<Link, string>
  tabs!: Table<Tab, string>
  lists!: Table<List, string>
  series!: Table<Series, string>
  settings!: Table<Setting, string>
  outbox!: Table<OutboxEntry, string>
  meta!: Table<MetaRow, string>

  constructor(name = 'magpie') {
    super(name)
    this.version(1).stores({
      tasks: 'id, scheduled_on, list_id, series_id',
      steps: 'id, task_id',
      links: 'id, task_id',
      tabs: 'id',
      lists: 'id, tab_id',
      series: 'id',
      settings: 'id, key',
      outbox: 'key',
      meta: 'key',
    })
  }

  store<T extends TableName>(name: T) {
    return this[name] as unknown as Table<Record<string, unknown> & { id: string; clocks: Record<string, string> }, string>
  }

  async getMeta<K extends keyof Meta>(key: K): Promise<Meta[K] | undefined> {
    return (await this.meta.get(key))?.value as Meta[K] | undefined
  }

  async setMeta<K extends keyof Meta>(key: K, value: Meta[K]) {
    await this.meta.put({ key, value })
  }
}

export const SYNCED_STORES = ['tasks', 'steps', 'links', 'tabs', 'lists', 'series', 'settings'] as const
export const ALL_STORES = [...SYNCED_STORES, 'outbox', 'meta'] as const
