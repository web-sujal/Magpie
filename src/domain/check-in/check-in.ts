import { addDays, dayOf, daysFrom, diffDays, startOfWeek, type Day } from '../dates/dates'
import { takenBy, takenKey, turnsIn } from '../repeat/occurrences'
import { occursOn } from '../repeat/rule'
import type { Series, Task } from '../tasks/types'

/** Moved this many times, a task shows up in Check-in to be decided on. */
export const STUCK_AFTER = 3
/** What a day holds until your own days say otherwise. */
export const USUAL_LIMIT = 5
const LOWEST_LIMIT = 3
const HIGHEST_LIMIT = 12
/** Finishing less than this share means the day held too much. */
const ENOUGH = 0.7
const STRONG = 0.85
/** Days needed before a size of day says anything. */
const MIN_DAYS = 3
const HISTORY_DAYS = 56

type Slipping = Pick<Task, 'kind' | 'scheduled_on' | 'done_at' | 'deleted_at' | 'created_at' | 'missed_on'>

/**
 * The missed days after an open task leaves `task.scheduled_on` for `to`, or null when nothing was missed.
 * A task is a promise once its day starts: moving it before that costs nothing, and so does moving one
 * that was only added today.
 */
export const missedAfter = (task: Slipping, to: Day | null, today: Day): Day[] | null => {
  const from = task.scheduled_on
  if (task.kind !== 'task' || !from || from === to || from > today || task.done_at || task.deleted_at) return null
  if (from === today && task.created_at && dayOf(new Date(task.created_at)) === today) return null
  const missed = task.missed_on ?? []
  return missed.includes(from) ? null : [...missed, from].sort()
}

export type DayTally = { day: Day; picked: number; done: number }

/**
 * How much was picked for each day, and how much of it got done. A dropped task still counts for the days it was missed on.
 * A weekly goal counts on the days it is done; what is left of it counts once the week is over, on its Sunday.
 */
export const tally = (tasks: readonly Task[], series: readonly Series[], days: readonly Day[], today: Day): DayTally[] => {
  const byDay = new Map(days.map((day) => [day, { day, picked: 0, done: 0 }]))
  const taken = takenBy(tasks)
  const goals = new Set(series.filter((s) => s.rule.times).map((s) => s.id))
  for (const t of tasks) {
    if (t.kind !== 'task' || (!t.done_at && t.series_id && goals.has(t.series_id))) continue
    const on = t.scheduled_on && byDay.get(t.scheduled_on)
    if (on && (t.done_at || !t.deleted_at)) {
      on.picked++
      if (t.done_at) on.done++
    }
    for (const day of t.missed_on ?? []) {
      const missed = day === t.scheduled_on ? undefined : byDay.get(day)
      if (missed) missed.picked++
    }
  }
  // Past days of a repeat that nobody touched were never stored.
  for (const s of series) {
    if (s.deleted_at) continue
    if (s.rule.times) {
      for (const day of days) {
        const monday = addDays(day, -6)
        // The week it was added in was never a whole one.
        if (day >= today || startOfWeek(day) !== monday || dayOf(new Date(s.created_at)) > monday) continue
        byDay.get(day)!.picked += turnsIn(s, day).filter((turn) => taken.get(takenKey(s.id, turn)) ?? true).length
      }
      continue
    }
    for (const day of days) if (day < today && occursOn(s, day) && !taken.has(takenKey(s.id, day))) byDay.get(day)!.picked++
  }
  return [...byDay.values()]
}

export const totals = (days: readonly DayTally[]) =>
  days.reduce((sum, d) => ({ picked: sum.picked + d.picked, done: sum.done + d.done }), { picked: 0, done: 0 })

const share = (days: readonly DayTally[]) => {
  const { picked, done } = totals(days)
  return picked ? done / picked : null
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

export type Limit = {
  /** How many tasks fit in a day. */
  count: number
  /** Share finished on days within the limit and over it. Null until there are enough of them. */
  within: number | null
  over: number | null
}

/** How many tasks a day holds: the size after which your own days stop getting finished. */
export const dayLimit = (history: readonly DayTally[]): Limit => {
  const days = history.filter((d) => d.picked > 0)
  const enough = (some: DayTally[]) => (some.length >= MIN_DAYS ? share(some) : null)
  const breaksAt = range(LOWEST_LIMIT, HIGHEST_LIMIT).find((n) => {
    const fuller = enough(days.filter((d) => d.picked === n + 1 || d.picked === n + 2))
    return fuller !== null && fuller < ENOUGH
  })
  // Never too full so far: the size of day you have shown you can finish, a few times over.
  const proven = days
    .filter((d) => d.done / d.picked >= ENOUGH)
    .map((d) => d.picked)
    .sort((a, b) => b - a)[MIN_DAYS - 1]
  const count = breaksAt ?? Math.min(HIGHEST_LIMIT, Math.max(USUAL_LIMIT, proven ?? 0))
  return {
    count,
    within: enough(days.filter((d) => d.picked <= count)),
    over: enough(days.filter((d) => d.picked > count)),
  }
}

export type Verdict = 'first' | 'quiet' | 'heavy' | 'slow' | 'steady' | 'strong'

export type Week = {
  verdict: Verdict
  /** The finished days looked at: this week so far, or on a Monday all of last week. */
  days: DayTally[]
  last: { picked: number; done: number }
  isLastWeek: boolean
  picked: number
  done: number
  limit: Limit
  /** Which of the first seven days this is. */
  dayNumber: number
}

const firstDay = (tasks: readonly Task[], today: Day): Day =>
  tasks.reduce((first, t) => {
    if (t.kind !== 'task') return first
    const day = t.missed_on?.[0] ?? (t.done_at || !t.deleted_at ? t.scheduled_on : null)
    return day && day < first ? day : first
  }, today)

/** One honest look at the week. Today is never judged. */
export const lookAtWeek = (tasks: readonly Task[], series: readonly Series[], today: Day): Week => {
  const monday = startOfWeek(today)
  const isLastWeek = monday === today
  const start = isLastWeek ? addDays(monday, -7) : monday
  const length = isLastWeek ? 7 : diffDays(monday, today)
  const history = tally(tasks, series, daysFrom(addDays(today, -HISTORY_DAYS), HISTORY_DAYS), today)
  const between = (from: Day) => history.filter((d) => d.day >= from && d.day < addDays(from, length))

  const days = between(start)
  const { picked, done } = totals(days)
  const limit = dayLimit(history)
  const dayNumber = diffDays(firstDay(tasks, today), today) + 1
  const active = days.filter((d) => d.picked > 0).length

  const judge = (): Verdict => {
    if (dayNumber <= 7) return 'first'
    if (picked === 0) return 'quiet'
    const rate = done / picked
    if (rate >= STRONG) return 'strong'
    if (rate >= ENOUGH) return 'steady'
    return picked / active > Math.max(LOWEST_LIMIT, limit.count * ENOUGH) ? 'heavy' : 'slow'
  }

  return { verdict: judge(), days, last: totals(between(addDays(start, -7))), isLastWeek, picked, done, limit, dayNumber }
}

/** Open tasks that keep moving and have moved again since you last decided on them. Most moved first. */
export const stuckTasks = (tasks: readonly Task[]): Task[] => {
  const moves = (t: Task) => t.missed_on?.length ?? 0
  return tasks
    .filter((t) => t.kind === 'task' && t.scheduled_on && !t.done_at && !t.deleted_at)
    .filter((t) => moves(t) >= STUCK_AFTER && moves(t) > (t.settled_at_miss ?? 0))
    .sort((a, b) => moves(b) - moves(a) || (a.id < b.id ? -1 : 1))
}
