import { groupByHeadings, sortForDisplay, type HeadingGroup } from '@/domain/order/order'
import type { Projection } from '@/domain/repeat/occurrences'
import { turnOf } from '@/domain/repeat/rule'
import type { Link, Series, Step, Task } from '@/domain/tasks/types'
import type { TaskRef } from '@/data/commands/tasks'

/** A row on screen: a stored task, or a repeat occurrence projected from its series. */
export type Item = Task & {
  ref: TaskRef
  projected: boolean
  steps: { done: number; total: number }
  hasNotes: boolean
  /** Links kept in details. One typed in the name is already on screen, so it does not count. */
  hasLinks: boolean
  repeats: boolean
  /** Which turn of a weekly goal it is. */
  turn: { nth: number; of: number } | null
}

export type ListView = {
  /** What keeps its place. In a Someday list that includes the done ones. */
  open: Item[]
  /** A day's done tasks, under the rest. */
  done: Item[]
  groups: HeadingGroup<Item>[]
  /** Tasks still to do. */
  count: number
  /** `open` in screen order, folded ones left out (for the keyboard). */
  visible: Item[]
}

export type Extras = { steps: Step[]; links: Link[]; series?: Series[] }

export const toItem = (task: Task, extras: Extras): Item => {
  const series = extras.series?.find((s) => s.id === task.series_id)
  const steps = extras.steps.filter((s) => s.task_id === task.id && !s.deleted_at)
  return {
    ...task,
    ref: task.id,
    projected: false,
    steps: { done: steps.filter((s) => s.done).length, total: steps.length },
    hasNotes: task.notes.trim().length > 0,
    hasLinks: extras.links.some((l) => l.task_id === task.id && !l.deleted_at),
    repeats: task.series_id !== null && task.scheduled_on !== null,
    turn: series && task.occurrence_on ? turnOf(series.rule, task.occurrence_on) : null,
  }
}

/** A projected occurrence looks like a task from its series template and sorts after stored open tasks. */
export const projectedItem = (p: Projection, series: Series): Item => ({
  id: p.id,
  ref: p,
  projected: true,
  kind: 'task',
  text: series.text,
  scheduled_on: p.day,
  list_id: null,
  position: '￿',
  done_at: null,
  highlight: series.highlight,
  notes: series.notes,
  at_time: series.at_time ?? null,
  folded: false,
  series_id: series.id,
  occurrence_on: p.occurrence_on,
  rolled_from: null,
  created_at: '',
  updated_at: '',
  deleted_at: null,
  clocks: {},
  steps: { done: 0, total: series.steps?.length ?? 0 },
  hasNotes: series.notes.trim().length > 0,
  hasLinks: (series.links?.length ?? 0) > 0,
  repeats: true,
  turn: turnOf(series.rule, p.occurrence_on),
})

export const buildList = (items: Item[]): ListView => {
  const { open, done } = sortForDisplay(items)
  const groups = groupByHeadings(open)
  const visible = groups.flatMap((g) => (g.heading ? (g.heading.folded ? [g.heading] : [g.heading, ...g.tasks]) : g.tasks))
  return { open, done, groups, count: open.filter((t) => t.kind !== 'heading' && !t.done_at).length, visible }
}
