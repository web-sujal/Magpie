import type { Day } from './dates'
import { phrase, type Phrase } from './parse'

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

/**
 * Every time in the text that says which half of the day it means: "5pm",
 * "at 5:30 pm", "17:00". "At 5" could be either, so it is not one.
 */
export const findTimes = (text: string): TimePhrase[] =>
  [...text.matchAll(TIMES)].map((match) => {
    const g = match.groups!
    const hour = g.noon ? 12 : g.h24 ? Number(g.h24) : (Number(g.h) % 12) + (g.half.toLowerCase() === 'p' ? 12 : 0)
    return { start: match.index, end: match.index + match[0].length, keep: '', time: `${pad(hour)}:${g.m24 ?? g.m ?? '00'}` }
  })
