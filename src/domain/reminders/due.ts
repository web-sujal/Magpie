import { AWAY_DAYS } from '../rollover/rollover'
import { addDays, diffDays, type Day } from '../dates/dates'
import { addMinutes, isTime, minutesBetween, momentIn, momentOf, splitMoment, type Moment, type Time } from '../dates/time'
import { project, replacedRepeats, takenBy, takenKey } from '../repeat/occurrences'
import type { RepeatRule } from '../repeat/rule'
import { parseClock } from '../sync/clock'
import type { Daily, ReminderKey } from './settings'
import { groupWords, morningWords, nightWords, taskWords } from './words'

/** Later than this, a reminder no longer helps, so it is let go. */
export const WINDOW_MINUTES = 120
/** More than this many at once become one notification. */
export const GROUP_OVER = 3

type Clocks = Record<string, string>
export type DueTask = {
  id: string
  kind: 'task' | 'heading'
  text: string
  scheduled_on: Day
  at_time: Time | null
  done_at: string | null
  series_id: string | null
  occurrence_on: Day | null
  clocks: Clocks
}
export type DueSeries = {
  id: string
  rule: RepeatRule
  starts_on: Day
  ends_on: Day | null
  text: string
  at_time: Time | null
  clocks: Clocks
}
export type DueSetting = { key: ReminderKey; value: unknown; clocks: Clocks }

/** Everything known about one device's person, as the server hands it over. */
export type DueInput = {
  timezone: string
  /** When reminders were turned on here. Nothing from before that is sent. */
  since: string
  /** Live tasks around today. */
  tasks: DueTask[]
  series: DueSeries[]
  /** Every stored occurrence around today, deleted ones too, so they are not made up again. */
  taken: { series_id: string; occurrence_on: Day }[]
  settings: DueSetting[]
  /** Keys already sent to this device. */
  sent: string[]
}

/** Which task a notification is about, enough to find it or to store a repeat that was never touched. */
export type TaskTarget = { id: string; series_id: string | null; occurrence_on: Day | null }

export type Notice = {
  /** What this covers. Each key is sent once per device. */
  keys: string[]
  title: string
  body: string
  /** A newer notification with the same tag replaces the older one. */
  tag: string
  /** The day to open. */
  day: Day
  /** Set when it is about one task, which gets the Done and In an hour buttons. */
  task?: TaskTarget
  /** Minutes it still makes sense to deliver it. */
  ttl: number
}

/**
 * What to send to one device at `now`. All times are read on that device's own
 * clock. The same input always gives the same keys, so running twice, late or
 * after a crash never invents a second reminder.
 */
export const dueNotices = (input: DueInput, now: Date): Notice[] => {
  const local = momentIn(input.timezone, now)
  const { day: today } = splitMoment(local)
  const from = addMinutes(local, -WINDOW_MINUTES)
  const sent = new Set(input.sent)
  const inZone = (iso: string) => momentIn(input.timezone, new Date(iso))
  const since = inZone(input.since)

  /** Due in the window, not sent, and already planned when its time came: "today 5pm" typed at 6 stays quiet. */
  const isDue = (at: Moment, key: string, clocks: (string | undefined)[]) =>
    at <= local &&
    at > from &&
    at >= since &&
    !sent.has(key) &&
    clocks.every((c) => !c || inZone(new Date(parseClock(c).wall).toISOString()) <= at)
  const ttl = (at: Moment) => WINDOW_MINUTES - minutesBetween(at, local)

  const setting = <T>(key: ReminderKey) => input.settings.find((s) => s.key === key) as { value: T; clocks: Clocks } | undefined

  // A turn of a weekly goal can be numbered later than tomorrow, so what is on the days around today counts as well.
  const taken = new Map([...input.taken.map((t) => [takenKey(t.series_id, t.occurrence_on), false] as const), ...takenBy(input.tasks)])
  const series = input.series.map((s) => ({ ...s, deleted_at: null }))
  const byId = new Map(series.map((s) => [s.id, s]))
  /** Repeats nobody has touched yet, as the tasks they would be. */
  const [goals, fixed] = [series.filter((s) => s.rule.times), series.filter((s) => !s.rule.times)]
  const projected = [
    ...[addDays(today, -1), today, addDays(today, 1)].flatMap((day) => project(fixed, [day], day, taken)),
    ...project(goals, [today, addDays(today, 1)], today, taken),
  ].map((p): DueTask => {
    const s = byId.get(p.series_id)!
    return {
      id: p.id,
      kind: 'task',
      text: s.text,
      scheduled_on: p.day,
      at_time: s.at_time,
      done_at: null,
      series_id: s.id,
      occurrence_on: p.occurrence_on,
      clocks: { at_time: s.clocks.at_time },
    }
  })
  const tasks = [...input.tasks, ...projected].filter((t) => t.kind === 'task')
  const open = tasks.filter((t) => !t.done_at)

  const notices: Notice[] = []

  if (setting<boolean>('remindTasks')?.value === true) {
    const due = open
      .filter((t) => isTime(t.at_time))
      .map((t) => {
        const at = momentOf(t.scheduled_on, t.at_time!)
        return { t, at, key: `task:${t.id}:${at}` }
      })
      .filter(({ t, at, key }) => isDue(at, key, [t.clocks.at_time, t.clocks.scheduled_on]))
      .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
    if (due.length > GROUP_OVER)
      notices.push({
        keys: due.map((d) => d.key),
        ...groupWords(due.map((d) => d.t.text)),
        tag: `tasks:${local}`,
        day: today,
        ttl: ttl(due[0].at),
      })
    else
      for (const { t, at, key } of due)
        notices.push({
          keys: [key],
          ...taskWords(t.text, splitMoment(at).time, addMinutes(at, 10) < local),
          tag: `task:${t.id}`,
          day: t.scheduled_on,
          task: { id: t.id, series_id: t.series_id, occurrence_on: t.occurrence_on },
          ttl: ttl(at),
        })
  }

  const daily = (key: 'remindMorning' | 'remindNight', words: () => { title: string; body: string }, opens: Day) => {
    const s = setting<Daily | null>(key)
    if (!s?.value?.on || !isTime(s.value.at)) return
    const at = momentOf(today, s.value.at)
    const name = `${key}:${today}`
    if (isDue(at, name, [s.clocks.value])) notices.push({ keys: [name], ...words(), tag: key, day: opens, ttl: ttl(at) })
  }
  // What was left behind lands on today when the app opens. After a long gap it asks first, so it is not counted.
  const left = open.filter((t) => t.scheduled_on < today && diffDays(t.scheduled_on, today) < AWAY_DAYS)
  const replaced = replacedRepeats(left, series, today)
  const forToday = [...open.filter((t) => t.scheduled_on === today), ...left.filter((t) => !replaced.has(t.id))]
  const tomorrow = addDays(today, 1)
  daily('remindMorning', () => morningWords(forToday.map((t) => t.text)), today)
  daily(
    'remindNight',
    () =>
      nightWords({
        left: forToday.length,
        done: tasks.filter((t) => t.scheduled_on === today && t.done_at).length,
        tomorrow: open.filter((t) => t.scheduled_on === tomorrow).length,
      }),
    tomorrow,
  )
  return notices
}
