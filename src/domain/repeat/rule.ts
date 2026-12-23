import { nextDateLike } from '../dates/parse'
import { addDays, addMonths, daysFrom, diffDays, parts, startOfWeek, WEEKDAYS, weekdayOf, type Day, type Weekday } from '../dates/dates'

export type Freq = 'day' | 'week' | 'month' | 'year'

/**
 * Missing parts come from `starts_on`: the weekday for weekly rules, the date for monthly and yearly ones.
 * `times` makes it a weekly goal: that many times a week, on any day. Its first days of the week, from Monday,
 * only number the turns ("1 of 2"); they are not the days to do it on.
 */
export type RepeatRule = { freq: Freq; interval: number; weekdays?: Weekday[]; times?: number }

export type SeriesDates = { rule: RepeatRule; starts_on: Day; ends_on: Day | null }

const monthsBetween = (a: Day, b: Day) => {
  const pa = parts(a)
  const pb = parts(b)
  return (pb.year - pa.year) * 12 + (pb.month - pa.month)
}

export const occursOn = ({ rule, starts_on, ends_on }: SeriesDates, day: Day): boolean => {
  if (day < starts_on || (ends_on !== null && day > ends_on)) return false
  const interval = Math.max(1, rule.interval)

  switch (rule.freq) {
    case 'day':
      return diffDays(starts_on, day) % interval === 0
    case 'week': {
      const fixed = rule.weekdays?.length ? rule.weekdays : [weekdayOf(starts_on)]
      const weekdays = rule.times ? WEEKDAYS.slice(0, rule.times) : fixed
      if (!weekdays.includes(weekdayOf(day))) return false
      const weeks = diffDays(startOfWeek(starts_on), startOfWeek(day)) / 7
      return weeks % interval === 0
    }
    case 'month':
    case 'year': {
      const step = rule.freq === 'year' ? interval * 12 : interval
      const months = monthsBetween(starts_on, day)
      // 31st → last day of shorter months; 29 Feb → 28 Feb in other years.
      return months % step === 0 && addMonths(starts_on, months) === day
    }
  }
}

/** The occurrence a repeat begins with when its first one is on `day`. A weekly goal counts whole weeks. */
export const firstOccurrence = (rule: RepeatRule, day: Day): Day => (rule.times ? startOfWeek(day) : day)

/** Which turn of a weekly goal an occurrence is: the first of two. */
export const turnOf = (rule: RepeatRule, occurrence: Day) =>
  rule.times ? { nth: WEEKDAYS.indexOf(weekdayOf(occurrence)) + 1, of: rule.times } : null

/** The date a typed repeat is pinned to: "the 5th", or "15 Jan". */
export type Anchor = { date: number; month?: number }

/** The first day a new repeat falls on, on or after `from`. "Every mon, thu" typed on a Tuesday starts on Thursday. */
export const firstDate = (rule: RepeatRule, from: Day, on?: Anchor): Day | null => {
  if (on) return nextDateLike(from, on.date, on.month)
  const weekdays = rule.weekdays
  if (!weekdays?.length) return from
  return daysFrom(from, 7).find((d) => weekdays.includes(weekdayOf(d))) ?? null
}

/** How far to look for the next or previous occurrence before giving up. */
const searchSpan = (rule: RepeatRule) => 366 * Math.max(1, rule.interval) + 31

/** The next `count` occurrences on or after `from`. */
export const nextDates = (series: SeriesDates, from: Day, count: number): Day[] => {
  const found: Day[] = []
  let day = from < series.starts_on ? series.starts_on : from
  for (let i = 0; i < searchSpan(series.rule) * count && found.length < count; i++) {
    if (series.ends_on !== null && day > series.ends_on) break
    if (occursOn(series, day)) found.push(day)
    day = addDays(day, 1)
  }
  return found
}

/** The latest occurrence strictly before `day`, if any. */
export const latestBefore = (series: SeriesDates, day: Day): Day | null => {
  let d = addDays(day, -1)
  for (let i = 0; i < searchSpan(series.rule) && d >= series.starts_on; i++) {
    if (occursOn(series, d)) return d
    d = addDays(d, -1)
  }
  return null
}

const WEEKDAY_NAMES: Record<Weekday, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
}

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

const joinNames = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x))

/** Plain words for the "understood as" hint and the details panel. */
export const describeRule = (rule: RepeatRule, starts_on?: Day): string => {
  const n = Math.max(1, rule.interval)
  const every = (unit: string) => (n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`)

  switch (rule.freq) {
    case 'day':
      return every('day')
    case 'week': {
      if (rule.times) return `${['Once', 'Twice'][rule.times - 1] ?? `${rule.times} times`} a week, any day`
      const days = rule.weekdays?.length ? rule.weekdays : starts_on ? [weekdayOf(starts_on)] : []
      const sorted = WEEKDAYS.filter((d) => days.includes(d))
      if (n === 1 && sameSet(sorted, ['mon', 'tue', 'wed', 'thu', 'fri'])) return 'Every weekday'
      if (n === 1 && sameSet(sorted, ['sat', 'sun'])) return 'Every weekend'
      const names = joinNames(sorted.map((d) => WEEKDAY_NAMES[d]))
      if (n === 1) return names ? `Every ${names}` : 'Every week'
      return names ? `${every('week')} on ${names}` : every('week')
    }
    case 'month':
      return starts_on ? `${every('month')} on the ${ordinal(parts(starts_on).date)}` : every('month')
    case 'year':
      return every('year')
  }
}
