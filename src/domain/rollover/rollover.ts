import { generateNKeysBetween } from 'fractional-indexing'
import { diffDays, type Day } from '../dates/dates'
import { byPosition, groupByHeadings, sortForDisplay } from '../order/order'

/** Days since the app was last opened that count as "been away" (asks before rolling). */
export const AWAY_DAYS = 4

type Row = {
  id: string
  kind: 'task' | 'heading'
  scheduled_on: string | null
  position: string
  done_at: string | null
  deleted_at: string | null
  rolled_from: string | null
  at_time?: string | null
}

export type Move = {
  id: string
  scheduled_on: Day | null
  list_id?: string | null
  position: string
  rolled_from: Day | null
  at_time?: null
}

/**
 * Open rows on past days, in the order they will land: oldest day first,
 * each day in its own order. A heading comes along only if it still owns open tasks.
 */
export const leftBehind = <T extends Row>(rows: readonly T[], today: Day): T[] => {
  const byDay = new Map<string, T[]>()
  for (const r of rows) {
    if (r.deleted_at || r.done_at || !r.scheduled_on || r.scheduled_on >= today) continue
    byDay.set(r.scheduled_on, [...(byDay.get(r.scheduled_on) ?? []), r])
  }
  return [...byDay.keys()].sort().flatMap((day) => {
    const { open } = sortForDisplay(byDay.get(day)!)
    return groupByHeadings(open).flatMap((g) => (g.tasks.length ? (g.heading ? [g.heading, ...g.tasks] : g.tasks) : []))
  })
}

/**
 * Move what was left behind to the top of today, keeping its order and marking
 * the first day it was missed. Same input gives the same output on any device,
 * and a second run finds nothing to do. A time was for the day it was missed on,
 * so it goes: nothing buzzes about the same task day after day.
 */
export const planRollover = <T extends Row>(rows: readonly T[], today: Day): Move[] => {
  const moving = leftBehind(rows, today)
  if (moving.length === 0) return []
  const firstToday = rows.filter((r) => !r.deleted_at && !r.done_at && r.scheduled_on === today).sort(byPosition)[0]
  const keys = generateNKeysBetween(null, firstToday?.position ?? null, moving.length)
  return moving.map((r, i) => ({
    id: r.id,
    scheduled_on: today,
    position: keys[i],
    rolled_from: r.rolled_from ?? r.scheduled_on,
    ...(r.at_time ? { at_time: null } : {}),
  }))
}

export const beenAway = (lastOpened: Day | null, today: Day) => lastOpened !== null && diffDays(lastOpened, today) >= AWAY_DAYS

/** "Start fresh": put what was left behind at the end of a Someday list instead. */
export const planMoveToSomeday = <T extends Row>(
  rows: readonly T[],
  today: Day,
  listId: string,
  listRows: readonly { id: string; position: string; done_at: string | null }[],
): Move[] => {
  const moving = leftBehind(rows, today)
  const last = sortForDisplay(listRows).open.at(-1)?.position ?? null
  const keys = generateNKeysBetween(last, null, moving.length)
  return moving.map((r, i) => ({
    id: r.id,
    scheduled_on: null,
    list_id: listId,
    position: keys[i],
    rolled_from: null,
    ...(r.at_time ? { at_time: null } : {}),
  }))
}
