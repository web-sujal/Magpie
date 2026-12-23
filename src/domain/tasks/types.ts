import type { Day } from '../dates/dates'
import type { Time } from '../dates/time'
import type { RepeatRule } from '../repeat/rule'
import type { TemplateLink, TemplateStep } from '../repeat/template'

export const HIGHLIGHTS = ['red', 'amber', 'blue', 'teal'] as const
export type Highlight = (typeof HIGHLIGHTS)[number]

/** Columns every synced row has. `clocks` holds the clock of each field's last change. */
export type SyncColumns = {
  id: string
  created_at: string
  updated_at: string
  deleted_at: string | null
  clocks: Record<string, string>
}

export type Task = SyncColumns & {
  kind: 'task' | 'heading'
  text: string
  scheduled_on: Day | null
  list_id: string | null
  position: string
  done_at: string | null
  highlight: Highlight | null
  notes: string
  folded: boolean
  series_id: string | null
  occurrence_on: Day | null
  rolled_from: Day | null
  /** The time to be reminded at, on its day. Rows saved before reminders existed have none. */
  at_time?: Time | null
  /** The days it was on and did not get done, oldest first. Rows saved before Check-in have none. */
  missed_on?: Day[] | null
  /** How many missed days it had when it was last decided on in Check-in. */
  settled_at_miss?: number | null
}

export type Step = SyncColumns & { task_id: string; text: string; done: boolean; position: string }
export type Link = SyncColumns & { task_id: string; url: string; label: string; position: string }
export type Tab = SyncColumns & { name: string; position: string }
export type List = SyncColumns & { tab_id: string; name: string; position: string }
export type Series = SyncColumns & {
  rule: RepeatRule
  starts_on: Day
  ends_on: Day | null
  text: string
  highlight: Highlight | null
  notes: string
  at_time?: Time | null
  /** What each day starts with. Rows saved before repeats remembered these have none. */
  steps?: TemplateStep[] | null
  links?: TemplateLink[] | null
}
export type Setting = SyncColumns & { key: string; value: unknown }

export type Tables = {
  tasks: Task
  steps: Step
  links: Link
  tabs: Tab
  lists: List
  series: Series
  settings: Setting
}
export type TableName = keyof Tables
export const TABLES = ['tabs', 'lists', 'series', 'tasks', 'steps', 'links', 'settings'] as const satisfies readonly TableName[]

/** Fields a user change may touch (sync bookkeeping is never edited directly). */
export type Editable<T extends TableName> = Omit<Tables[T], keyof SyncColumns> & { deleted_at: string | null }

/** Defaults for a new row, matching the database defaults. */
export const DEFAULTS: { [T in TableName]: Partial<Editable<T>> } = {
  tasks: {
    kind: 'task',
    text: '',
    scheduled_on: null,
    list_id: null,
    position: 'a0',
    done_at: null,
    highlight: null,
    notes: '',
    folded: false,
    series_id: null,
    occurrence_on: null,
    rolled_from: null,
    at_time: null,
    missed_on: null,
    settled_at_miss: null,
    deleted_at: null,
  },
  steps: { text: '', done: false, position: 'a0', deleted_at: null },
  links: { label: '', position: 'a0', deleted_at: null },
  tabs: { name: '', position: 'a0', deleted_at: null },
  lists: { name: '', position: 'a0', deleted_at: null },
  series: { ends_on: null, text: '', highlight: null, notes: '', at_time: null, steps: null, links: null, deleted_at: null },
  settings: { value: null, deleted_at: null },
}

/** One definition of every limit, shared by validation and input hints. */
export const LIMITS = {
  taskText: 500,
  notes: 20_000,
  stepText: 300,
  steps: 50,
  links: 20,
  listName: 60,
  tabName: 40,
  url: 2_000,
} as const
