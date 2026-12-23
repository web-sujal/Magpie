import { addDays, addMonths, daysInMonth, fromParts, isDay, parts, startOfWeek, WEEKDAYS, weekdayOf, type Day, type Weekday } from './dates'

/** A phrase found in typed text. `keep` is what stays in the task's name once the phrase is taken out. */
export type Phrase = { start: number; end: number; keep: string }
export type DatePhrase = Phrase & { day: Day }

/** A phrase stands on its own: not inside a word, a link, "friday's" or "today-only". */
export const phrase = (body: string) => new RegExp(`(?<![^\\s(])(?:${body})(?=$|[\\s.,!?;:)])`, 'gi')

const FULL_DAY = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday'
const SHORT_DAY = 'mon|tues|tue|weds|wed|thurs|thur|thu|fri|sat|sun'
export const DAY_NAME = `(?:${FULL_DAY}|${SHORT_DAY})`
export const toWeekday = (name: string) => name.slice(0, 3).toLowerCase() as Weekday

export const MONTH =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?'
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const toMonth = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const COUNT = `(?:\\d{1,3}|an?|${WORDS.join('|')})`
export const toCount = (word: string) =>
  /^\d+$/.test(word) ? Number(word) : /^an?$/i.test(word) ? 1 : WORDS.indexOf(word.toLowerCase()) + 1

/** "tomorrow morning" goes to tomorrow, and the name still says when. */
export const PART = '(?:\\s+(?<part>morning|afternoon|evening|night))?'
export const keepPart = (part?: string) => (!part ? '' : part.toLowerCase() === 'night' ? 'at night' : `in the ${part.toLowerCase()}`)

/** The first valid date on or after `from` with this day of the month, and this month if given. */
export const nextDateLike = (from: Day, date: number, month?: number): Day | null => {
  const { year, month: m } = parts(from)
  if (date < 1 || date > 31) return null
  // Eight years covers the longest wait, 29 February.
  for (let i = 0; i <= 12 * 8; i++) {
    const y = year + Math.floor((m - 1 + i) / 12)
    const mm = ((m - 1 + i) % 12) + 1
    if ((month && mm !== month) || date > daysInMonth(y, mm)) continue
    const day = fromParts(y, mm, date)
    if (day >= from) return day
  }
  return null
}

const nextWeekday = (from: Day, name: string) =>
  addDays(from, (WEEKDAYS.indexOf(toWeekday(name)) - WEEKDAYS.indexOf(weekdayOf(from)) + 7) % 7)
const inWeekOf = (monday: Day, name: string) => addDays(monday, WEEKDAYS.indexOf(toWeekday(name)))
const lastOfMonth = (day: Day) => fromParts(parts(day).year, parts(day).month, daysInMonth(parts(day).year, parts(day).month))
const firstOfMonth = (day: Day) => fromParts(parts(day).year, parts(day).month, 1)

const step = (from: Day, count: number, unit: string): Day =>
  unit === 'day'
    ? addDays(from, count)
    : unit === 'week'
      ? addDays(from, 7 * count)
      : addMonths(from, unit === 'month' ? count : 12 * count)

const exact = (year: number, month: number, date: number) => {
  const day = fromParts(year < 100 ? 2000 + year : year, month, date)
  return isDay(day) ? day : null
}

/** Day first, as in 28/12. When that cannot be a date, month first, as in 12/28. */
const dayFirst = (a: number, b: number) => (b > 12 && a <= 12 ? { date: b, month: a } : { date: a, month: b })

/** At the end of the text, or with only a time after it. */
export const atEnd = (after: string) =>
  /^[\s.,!?)]*($|(at\s+)?\d{1,2}(:\d\d|\s?[ap]m)|at\s+(noon|midnight|\d{1,2}\s+(in\s+the|at\s+night)))/i.test(after)
const afterPreposition = (before: string) => /(^|\s)(on|by|due|for|starting|from|until|till)\s+(the\s+)?$/i.test(before)

type Match = { g: Record<string, string | undefined>; today: Day; before: string; after: string }
type Rule = { re: RegExp; day: (m: Match) => Day | null; keep?: (m: Match, text: string) => string }

const WEEKDAY_PREFIX = `(?:${DAY_NAME},?\\s+)?`
const ORDINAL = '(?:st|nd|rd|th)'
const keepsPart = ({ g }: Match) => keepPart(g.part)

const RULES: Rule[] = [
  { re: phrase(`today${PART}`), day: (m) => m.today, keep: keepsPart },
  { re: phrase('tonight|this\\s+(?:morning|afternoon|evening)'), day: (m) => m.today, keep: (_, text) => text },
  {
    re: phrase(`(?:tomorrow|tommorow|tommorrow|tomorow|tmrw|tmr|tmw|2mrw|2moro)${PART}`),
    day: (m) => addDays(m.today, 1),
    keep: keepsPart,
  },
  { re: phrase(`(?:the\\s+)?day\\s+after\\s+tomorrow${PART}`), day: (m) => addDays(m.today, 2), keep: keepsPart },
  {
    re: phrase(`(?:(?<which>next|this\\s+coming|this|coming)\\s+)?(?<name>${DAY_NAME})${PART}`),
    day: ({ g, today, before, after }) => {
      const which = g.which?.toLowerCase()
      // "sun" and "sat" are also words, so on their own they count only where a date would be.
      if (!which && !g.part && g.name!.length < 6 && !atEnd(after) && !afterPreposition(before)) return null
      if (which === 'next') return inWeekOf(addDays(startOfWeek(today), 7), g.name!)
      return nextWeekday(which === 'this' ? today : addDays(today, 1), g.name!)
    },
    keep: keepsPart,
  },
  {
    re: phrase(`(?<a>${DAY_NAME})\\s+next\\s+week|next\\s+week\\s+(?:on\\s+)?(?<b>${DAY_NAME})`),
    day: ({ g, today }) => inWeekOf(addDays(startOfWeek(today), 7), (g.a ?? g.b)!),
  },
  { re: phrase('next\\s+week'), day: (m) => addDays(startOfWeek(m.today), 7) },
  { re: phrase('next\\s+month'), day: (m) => firstOfMonth(addMonths(m.today, 1)) },
  { re: phrase('next\\s+year'), day: (m) => fromParts(parts(m.today).year + 1, 1, 1) },
  {
    re: phrase('(?:this|the)\\s+weekend'),
    day: ({ today }) => (weekdayOf(today) === 'sun' ? today : nextWeekday(today, 'sat')),
  },
  { re: phrase('next\\s+weekend'), day: (m) => inWeekOf(addDays(startOfWeek(m.today), 7), 'sat') },
  { re: phrase('(?:the\\s+)?end\\s+of\\s+(?:the\\s+|this\\s+)?month|(?:the\\s+)?month\\s+end'), day: (m) => lastOfMonth(m.today) },
  { re: phrase('(?:the\\s+)?end\\s+of\\s+next\\s+month'), day: (m) => lastOfMonth(addMonths(m.today, 1)) },
  { re: phrase('(?:the\\s+)?end\\s+of\\s+(?:the\\s+|this\\s+)?year'), day: (m) => fromParts(parts(m.today).year, 12, 31) },
  {
    re: phrase(
      `(?:in|after)\\s+(?<n>${COUNT})\\s+(?<unit>day|week|month|year)s?|(?<n2>${COUNT})\\s+(?<unit2>day|week|month|year)s?\\s+from\\s+(?:now|today)`,
    ),
    day: ({ g, today }) => step(today, toCount((g.n ?? g.n2)!), (g.unit ?? g.unit2)!.toLowerCase()),
  },
  {
    re: phrase(
      `${WEEKDAY_PREFIX}(?:(?<d>\\d{1,2})${ORDINAL}?\\s*(?:of\\s+)?(?<m>${MONTH})|(?<m2>${MONTH})\\s*(?<d2>\\d{1,2})${ORDINAL}?)(?:,?\\s+(?<y>20\\d\\d))?`,
    ),
    day: ({ g, today }) => {
      const date = Number(g.d ?? g.d2)
      const month = toMonth((g.m ?? g.m2)!)
      return g.y ? exact(Number(g.y), month, date) : nextDateLike(today, date, month)
    },
  },
  { re: phrase('(?<y>20\\d\\d)-(?<m>\\d{1,2})-(?<d>\\d{1,2})'), day: ({ g }) => exact(Number(g.y), Number(g.m), Number(g.d)) },
  {
    re: phrase('(?<a>\\d{1,2})([/.-])(?<b>\\d{1,2})\\2(?<y>20\\d\\d|\\d\\d)'),
    day: ({ g }) => {
      const { date, month } = dayFirst(Number(g.a), Number(g.b))
      return exact(Number(g.y), month, date)
    },
  },
  {
    re: phrase('(?<a>\\d{1,2})/(?<b>\\d{1,2})'),
    day: ({ g, today, before, after }) => {
      const [a, b] = [Number(g.a), Number(g.b)]
      // "1/2 a cup" and "support 24/7" are not dates; "on 1/2" is.
      const ordinary = (a < b && b <= 4) || (a === 24 && b === 7)
      if (!afterPreposition(before) && (ordinary || !atEnd(after))) return null
      const { date, month } = dayFirst(a, b)
      return month >= 1 && month <= 12 ? nextDateLike(today, date, month) : null
    },
  },
  {
    re: phrase(`(?<the>the\\s+)?(?<d>\\d{1,2})${ORDINAL}(?:\\s+(?:of\\s+)?(?<which>this|next)\\s+month)?`),
    day: ({ g, today, before, after }) => {
      if (g.which) {
        const month = g.which.toLowerCase() === 'next' ? firstOfMonth(addMonths(today, 1)) : today
        const day = nextDateLike(month, Number(g.d))
        return day && parts(day).month === parts(month).month ? day : null
      }
      // "the 5th chapter" and "28th birthday" are not dates.
      return afterPreposition(before) || (g.the && atEnd(after)) ? nextDateLike(today, Number(g.d)) : null
    },
  },
]

/** Every date in the text, today or later, in no particular order. They may overlap. */
export const findDates = (text: string, today: Day): DatePhrase[] =>
  RULES.flatMap(({ re, day: read, keep }) =>
    [...text.matchAll(re)].flatMap((match) => {
      const start = match.index
      const end = start + match[0].length
      const m: Match = { g: match.groups ?? {}, today, before: text.slice(0, start), after: text.slice(end) }
      const day = read(m)
      return day && day >= today && isDay(day) ? [{ start, end, day, keep: keep?.(m, match[0]) ?? '' }] : []
    }),
  )

const NAMED_MONTH = phrase(`(?<end>(?:the\\s+)?end\\s+of\\s+)?(?<m>${MONTH})(?:\\s+(?<y>20\\d\\d))?`)
/**
 * Months named without a date, for "until march" and "starting march". Until a
 * month means up to the day before it; until the end of it, all of it.
 */
export const findMonths = (text: string, today: Day): (Phrase & { from: Day; until: Day })[] =>
  [...text.matchAll(NAMED_MONTH)].map((match) => {
    const g = match.groups!
    const month = toMonth(g.m)
    const now = parts(today)
    const passed = g.end ? month < now.month : month <= now.month
    const first = fromParts(g.y ? Number(g.y) : now.year + (passed ? 1 : 0), month, 1)
    return {
      start: match.index,
      end: match.index + match[0].length,
      keep: '',
      from: first,
      until: g.end ? lastOfMonth(first) : addDays(first, -1),
    }
  })

/** The phrase reaching furthest right, and the longest of those: a date usually comes last. */
export const lastPhrase = <T extends Phrase>(found: T[]): T | undefined => [...found].sort((a, b) => b.end - a.end || a.start - b.start)[0]

/** Read a whole text as one date, as typed in "Move to" and the command menu. */
export const parseDay = (text: string, today: Day): Day | null => {
  const clean = text.trim().replace(/^(on|by)\s+/i, '')
  return lastPhrase(findDates(clean, today).filter((d) => d.start === 0 && d.end === clean.length))?.day ?? null
}
