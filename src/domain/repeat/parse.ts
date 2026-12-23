import { WEEKDAYS, type Weekday } from '../dates/dates'
import { atEnd, COUNT, DAY_NAME, keepPart, MONTH, PART, phrase, toCount, toMonth, toWeekday, type Phrase } from '../dates/parse'
import type { Anchor, RepeatRule } from './rule'

/** A repeat found in typed text. `on` is the date it was pinned to, as in "every month on the 5th". */
export type RepeatPhrase = Phrase & { rule: RepeatRule; on?: Anchor }

const EVERY = '(?:every|each)\\s+'
const OTHER = '(?:other|alternate|second)'
const DAYS = `${DAY_NAME}s?(?:(?:\\s*(?:,|&|/|\\band\\b)\\s*|\\s+)+${DAY_NAME}s?)*`
const PLURAL_DAYS = '(?:mon|tues|wednes|thurs|fri|satur|sun)days'
const ORDINAL = '(?:st|nd|rd|th)'
const WORKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri']

const daysIn = (list: string): Weekday[] => {
  const named = [...list.matchAll(new RegExp(DAY_NAME, 'gi'))].map((m) => toWeekday(m[0]))
  return WEEKDAYS.filter((d) => named.includes(d))
}

/** "mon to fri", also over the weekend: "fri to mon". */
const dayRange = (from: string, to: string): Weekday[] => {
  const a = WEEKDAYS.indexOf(toWeekday(from))
  const b = WEEKDAYS.indexOf(toWeekday(to))
  return WEEKDAYS.filter((_, i) => (a <= b ? i >= a && i <= b : i >= a || i <= b))
}

const every = (unit: string, interval: number): RepeatRule => {
  switch (unit) {
    case 'weekday':
    case 'workday':
    case 'working day':
      return { freq: 'week', interval, weekdays: WORKDAYS }
    case 'weekend':
      return { freq: 'week', interval, weekdays: ['sat', 'sun'] }
    case 'fortnight':
      return { freq: 'week', interval: 2 * interval }
    case 'quarter':
      return { freq: 'month', interval: 3 * interval }
    default:
      return { freq: unit as RepeatRule['freq'], interval }
  }
}

const SINGLE: Record<string, [unit: string, interval: number]> = {
  daily: ['day', 1],
  everyday: ['day', 1],
  weekly: ['week', 1],
  biweekly: ['week', 2],
  fortnightly: ['week', 2],
  monthly: ['month', 1],
  quarterly: ['quarter', 1],
  yearly: ['year', 1],
  annually: ['year', 1],
}

type Groups = Record<string, string | undefined>
type Rule = { re: RegExp; read: (g: Groups, after: string) => { rule: RepeatRule; on?: Anchor } | null; keep?: (g: Groups) => string }

const DATE = `(?:(?<d>\\d{1,2})${ORDINAL}?\\s+(?:of\\s+)?(?<m>${MONTH})|(?<m2>${MONTH})\\s+(?<d2>\\d{1,2})${ORDINAL}?)`
const yearly: Rule['read'] = ({ d, m, d2, m2 }) => ({
  rule: { freq: 'year', interval: 1 },
  on: { date: Number(d ?? d2), month: toMonth((m ?? m2)!) },
})

const RULES: Rule[] = [
  // every day, every other week, every 3 months, every 2 weeks on mon and thu, every month on the 5th
  {
    re: phrase(
      `${EVERY}(?:(?<other>${OTHER})\\s+|(?<n>${COUNT})\\s+)?(?<unit>day|week|month|year|weekday|workday|working\\s+day|weekend|fortnight|quarter)s?` +
        `(?:\\s+on\\s+(?:(?<days>${DAYS})|(?:the\\s+)?(?<date>\\d{1,2})${ORDINAL}?))?`,
    ),
    read: ({ other, n, unit, days, date }) => {
      const interval = other ? 2 : n ? toCount(n) : 1
      const name = unit!.toLowerCase().replace(/\s+/g, ' ')
      if (interval < 1 || interval > 99) return null
      const rule = every(name, interval)
      if (days) return name === 'week' || name === 'fortnight' ? { rule: { ...rule, weekdays: daysIn(days) } } : null
      if (date) return rule.freq === 'month' ? { rule, on: { date: Number(date) } } : null
      return { rule }
    },
  },
  // twice a week, 3x a week, three times per week: that many, on any day
  {
    re: phrase(`(?:(?<word>once|twice|thrice)|(?<n>${COUNT})\\s*(?:x|times))(?:\\s*(?:a|per|each|every|/)\\s*week|\\s+weekly)`),
    read: ({ word, n }) => {
      const times = word ? ['once', 'twice', 'thrice'].indexOf(word.toLowerCase()) + 1 : toCount(n!)
      return times >= 1 && times <= 7 ? { rule: { freq: 'week', interval: 1, times } } : null
    },
  },
  { re: phrase('once\\s+a\\s+(?<unit>day|month|year)'), read: ({ unit }) => ({ rule: every(unit!.toLowerCase(), 1) }) },
  { re: phrase('(?:on\\s+)?alternate\\s+days'), read: () => ({ rule: { freq: 'day', interval: 2 } }) },
  {
    re: phrase(`${EVERY}(?<part>morning|afternoon|evening|night)`),
    read: () => ({ rule: { freq: 'day', interval: 1 } }),
    keep: ({ part }) => keepPart(part),
  },
  // every mon, thu; every other friday; on mondays; every mon to fri
  {
    re: phrase(`${EVERY}(?:(?<other>${OTHER})\\s+)?(?<days>${DAYS})${PART}`),
    read: ({ other, days }) => ({ rule: { freq: 'week', interval: other ? 2 : 1, weekdays: daysIn(days!) } }),
    keep: ({ part }) => keepPart(part),
  },
  {
    re: phrase(`(?:on\\s+)?(?<days>${PLURAL_DAYS}(?:(?:\\s*(?:,|&|\\band\\b)\\s*)+${PLURAL_DAYS})*)`),
    read: ({ days }) => ({ rule: { freq: 'week', interval: 1, weekdays: daysIn(days!) } }),
  },
  { re: phrase('on\\s+(?<unit>weekday|weekend)s'), read: ({ unit }) => ({ rule: every(unit!.toLowerCase(), 1) }) },
  {
    re: phrase(`${EVERY}(?<from>${DAY_NAME})\\s*(?:-|–|to|through)\\s*(?<to>${DAY_NAME})`),
    read: ({ from, to }) => ({ rule: { freq: 'week', interval: 1, weekdays: dayRange(from!, to!) } }),
  },
  // every 5th, on the 5th of every month
  {
    re: phrase(
      `${EVERY}(?<a>\\d{1,2})${ORDINAL}(?:\\s+of\\s+(?:the|every|each)\\s+month)?|(?:on\\s+)?(?:the\\s+)?(?<b>\\d{1,2})${ORDINAL}\\s+(?:of\\s+)?${EVERY}month`,
    ),
    read: ({ a, b }) => ({ rule: { freq: 'month', interval: 1 }, on: { date: Number(a ?? b) } }),
  },
  // every 15 jan, every jan 15th, every year on 15 jan, on jan 15 every year
  {
    re: phrase(`${EVERY}(?:year\\s+on\\s+)?${DATE}`),
    read: yearly,
  },
  {
    re: phrase(`(?:on\\s+)?${DATE}\\s+${EVERY}year`),
    read: yearly,
  },
  // "Write weekly report" is not a repeat, "Write report weekly" is.
  {
    re: phrase(`(?<word>${Object.keys(SINGLE).join('|')})`),
    read: ({ word }, after) =>
      atEnd(after) || /^\s+(starting|from|until|till)\s/i.test(after) ? { rule: every(...SINGLE[word!.toLowerCase()]) } : null,
  },
]

/** Every repeat in the text, in no particular order. "Read every chapter" has none. */
export const findRepeats = (text: string): RepeatPhrase[] =>
  RULES.flatMap(({ re, read, keep }) =>
    [...text.matchAll(re)].flatMap((match) => {
      const start = match.index
      const end = start + match[0].length
      const g = match.groups ?? {}
      const found = read(g, text.slice(end))
      return found ? [{ start, end, keep: keep?.(g) ?? '', ...found }] : []
    }),
  )
