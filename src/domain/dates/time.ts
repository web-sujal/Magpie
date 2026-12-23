import type { Day } from './dates'
import { COUNT, DAY_NAME, phrase, toCount, type Phrase } from './parse'

/** A time of day as 'HH:MM', 24 hours. Plain text, like Day: "5pm" means 5pm wherever you are. */
export type Time = string
export type TimePhrase = Phrase & { time: Time }

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
export const isTime = (value: unknown): value is Time => typeof value === 'string' && TIME_RE.test(value)

const pad = (n: number) => String(n).padStart(2, '0')

/** The local time at `now`. */
export const timeOf = (now: Date): Time => `${pad(now.getHours())}:${pad(now.getMinutes())}`

/** "5pm", "5:30pm". */
export const timeLabel = (time: Time): string => {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''}${h < 12 ? 'am' : 'pm'}`
}

/** A day and time together, as 'YYYY-MM-DDTHH:MM'. Sorts correctly as text. */
export type Moment = string
export const momentOf = (day: Day, time: Time): Moment => `${day}T${time}`
export const splitMoment = (moment: Moment): { day: Day; time: Time } => ({ day: moment.slice(0, 10), time: moment.slice(11, 16) })

// Read as UTC only to do sums: a Moment has no time zone.
const toMs = (moment: Moment) => Date.parse(`${moment}Z`)
export const addMinutes = (moment: Moment, minutes: number): Moment => new Date(toMs(moment) + minutes * 60_000).toISOString().slice(0, 16)
export const minutesBetween = (a: Moment, b: Moment) => (toMs(b) - toMs(a)) / 60_000

/** What a clock on the wall in `timezone` shows at `now`. */
export const momentIn = (timezone: string, now: Date): Moment => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)!.value
  return momentOf(`${get('year')}-${get('month')}-${get('day')}`, `${get('hour')}:${get('minute')}`)
}

const TIMES = phrase(
  '(?:(?:at|by|@)\\s*)?(?:(?<h>1[0-2]|0?[1-9])(?:[:.](?<m>[0-5]\\d))?\\s?(?<half>[ap])(?:m|\\.m\\.?)|(?<h24>[01]\\d|2[0-3]):(?<m24>[0-5]\\d))|at\\s+(?<noon>noon)',
)

type Half = 'morning' | 'afternoon' | 'evening' | 'night'
const HALF = '(?:morning|afternoon|evening|tonight|night)'
/** "at 8", or "8:30": an hour that needs a word next to it to say which half of the day. */
const BARE = phrase(
  '(?:(?:at|by|@)\\s*(?<h>1[0-2]|[1-9])(?:[:.](?<m>[0-5]\\d))?|(?<h2>1[0-2]|[1-9]):(?<m2>[0-5]\\d))(?:\\s+(?:in\\s+the\\s+(?<part>morning|afternoon|evening)|at\\s+(?<night>night)))?',
)
const HALF_BEFORE = new RegExp(`(?<![^\\s(])(${HALF})\\s*,?\\s*$`, 'i')
const HALF_AFTER = new RegExp(`^\\s+(?:(?:on|this|every|each|today|tomorrow|tmrw|${DAY_NAME})\\s+)*(${HALF})(?![a-z])`, 'i')

/** The hour on a 24 hour clock, or null when nobody says it that way: "tonight at 2" is left alone. */
const hourIn = (hour: number, half: Half): number | null => {
  if (half === 'morning') return hour < 12 ? hour : null
  if (half === 'afternoon') return hour === 12 ? 12 : hour <= 6 ? hour + 12 : null
  return hour >= (half === 'evening' ? 4 : 5) && hour < 12 ? hour + 12 : null
}

const findBareTimes = (text: string): TimePhrase[] =>
  [...text.matchAll(BARE)].flatMap((match) => {
    const g = match.groups!
    const end = match.index + match[0].length
    const word = g.part ?? g.night ?? HALF_AFTER.exec(text.slice(end))?.[1] ?? HALF_BEFORE.exec(text.slice(0, match.index))?.[1]
    const hour = word ? hourIn(Number(g.h ?? g.h2), word.toLowerCase().replace('tonight', 'night') as Half) : null
    return hour === null ? [] : [{ start: match.index, end, keep: '', time: `${pad(hour)}:${g.m ?? g.m2 ?? '00'}` }]
  })

/**
 * Every time in the text that says which half of the day it means: "5pm",
 * "at 5:30 pm", "17:00", "tonight at 8". "At 5" could be either, so it is not one.
 */
export const findTimes = (text: string): TimePhrase[] => {
  const bare = findBareTimes(text)
  const full = [...text.matchAll(TIMES)].map((match) => {
    const g = match.groups!
    const hour = g.noon ? 12 : g.h24 ? Number(g.h24) : (Number(g.h) % 12) + (g.half.toLowerCase() === 'p' ? 12 : 0)
    return { start: match.index, end: match.index + match[0].length, keep: '', time: `${pad(hour)}:${g.m24 ?? g.m ?? '00'}` }
  })
  // "tonight at 10:30" also looks like 10:30 in the morning; the word next to it decides.
  return [...full.filter((f) => !bare.some((b) => f.start < b.end && b.start < f.end)), ...bare].sort((a, b) => a.start - b.start)
}

const UNCLEAR = phrase('(?:at|by|@)\\s*(?<h>1[0-2]|[1-9])(?:[:.][0-5]\\d)?')
/** Hours that could be either half of the day: "at 5". `end` is where "am" or "pm" would go. */
export const findUnclearHours = (text: string) =>
  [...text.matchAll(UNCLEAR)].map((m) => ({ start: m.index, end: m.index + m[0].length, hour: m[0].replace(/^\D+/, '') }))

const HOURS = '\\s*(?:hours?|hrs?|h)'
const MINUTES = '\\s*(?:minutes?|mins?)'
const LENGTH = `(?:(?<half>half\\s+an\\s+hour)|(?<h>\\d+\\.\\d+|${COUNT})${HOURS}(?:\\s+(?:(?<more>and\\s+a\\s+half)|(?:and\\s+)?(?<m>${COUNT})${MINUTES}))?|(?<m2>${COUNT})${MINUTES})`
const SOON = [phrase(`in\\s+${LENGTH}`), phrase(`${LENGTH}\\s+from\\s+now`)]

/** "in 2 hours", "in half an hour", "20 minutes from now": a day and time counted from `now`. */
export const findSoon = (text: string, now: Moment): (Phrase & { day: Day; time: Time })[] =>
  SOON.flatMap((re) =>
    [...text.matchAll(re)].flatMap((match) => {
      const g = match.groups!
      const count = (word?: string) => (!word ? 0 : word.includes('.') ? Number(word) : toCount(word))
      const minutes = Math.round(60 * (count(g.h) + (g.half || g.more ? 0.5 : 0))) + count(g.m ?? g.m2)
      return minutes > 0
        ? [{ start: match.index, end: match.index + match[0].length, keep: '', ...splitMoment(addMinutes(now, minutes)) }]
        : []
    }),
  )
