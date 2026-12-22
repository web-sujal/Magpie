import type { Day } from '@/domain/dates/dates'
import { byPosition } from '@/domain/order/order'
import type { Task } from '@/domain/tasks/types'
import type { MagpieDB } from '../db'

const live = <T extends { deleted_at: string | null }>(rows: T[]) => rows.filter((r) => !r.deleted_at)

export const tasksOnDay = async (db: MagpieDB, day: Day) => live(await db.tasks.where('scheduled_on').equals(day).toArray())
export const tasksInList = async (db: MagpieDB, listId: string) => live(await db.tasks.where('list_id').equals(listId).toArray())

export const liveSteps = async (db: MagpieDB, taskId: string) =>
  live(await db.steps.where('task_id').equals(taskId).toArray()).sort(byPosition)
export const liveLinks = async (db: MagpieDB, taskId: string) =>
  live(await db.links.where('task_id').equals(taskId).toArray()).sort(byPosition)

/** A task's steps and links as a repeat remembers them: nothing is ticked on a new day. */
export const templateOf = async (db: MagpieDB, taskId: string) => ({
  steps: (await liveSteps(db, taskId)).map(({ id, text }) => ({ id, text })),
  links: (await liveLinks(db, taskId)).map(({ id, url, label }) => ({ id, url, label })),
})

/** Where a task lives: a day or a Someday list. */
export type Place = { day: Day } | { listId: string }

export const placeOf = (task: Pick<Task, 'scheduled_on' | 'list_id'>): Place =>
  task.scheduled_on ? { day: task.scheduled_on } : { listId: task.list_id! }

export const tasksIn = (db: MagpieDB, place: Place) => ('day' in place ? tasksOnDay(db, place.day) : tasksInList(db, place.listId))

export const placeFields = (place: Place) =>
  'day' in place ? { scheduled_on: place.day, list_id: null } : { scheduled_on: null, list_id: place.listId }

export const mustGet = async <T>(promise: Promise<T | undefined>, what: string): Promise<T> => {
  const row = await promise
  if (!row) throw new Error(`${what} not found`)
  return row
}
