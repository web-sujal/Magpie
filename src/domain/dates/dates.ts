/** A calendar day as 'YYYY-MM-DD'. Plain text, so it never shifts with time zones. */
export type Day = string

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export type Weekday = (typeof WEEKDAYS)[number]
export const WEEKDAY_NAMES: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const MS_PER_DAY = 86_400_000

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

export const isDay = (value: unknown): value is Day => {
  if (typeof value !== 'string' || !DAY_RE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m)
}

/** The user's local calendar day at `now`. The only place a Date becomes a Day. */
export const dayOf = (now: Date): Day => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

export const parts = (day: Day) => {
  const [year, month, date] = day.split('-').map(Number)
  return { year, month, date }
}

export const fromParts = (year: number, month: number, date: number): Day => `${pad(year, 4)}-${pad(month)}-${pad(date)}`

const toUtc = (day: Day) => {
  const { year, month, date } = parts(day)
  return Date.UTC(year, month - 1, date)
}

const fromUtc = (ms: number): Day => {
  const d = new Date(ms)
  return fromParts(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

export const addDays = (day: Day, n: number): Day => fromUtc(toUtc(day) + n * MS_PER_DAY)

/** Whole days from `a` to `b` (positive when b is later). */
export const diffDays = (a: Day, b: Day): number => Math.round((toUtc(b) - toUtc(a)) / MS_PER_DAY)

export const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

export const daysInMonth = (year: number, month: number) =>
  [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]

/** Monday-first weekday. */
export const weekdayOf = (day: Day): Weekday => WEEKDAYS[(new Date(toUtc(day)).getUTCDay() + 6) % 7]

/** The Monday on or before `day`. */
export const startOfWeek = (day: Day): Day => addDays(day, -WEEKDAYS.indexOf(weekdayOf(day)))

/** Add months, keeping the date but clamping to the month's last day (31 Jan + 1 = 28/29 Feb). */
export const addMonths = (day: Day, n: number, wantedDate = parts(day).date): Day => {
  const { year, month } = parts(day)
  const index = year * 12 + (month - 1) + n
  const y = Math.floor(index / 12)
  const m = (index % 12) + 1
  return fromParts(y, m, Math.min(wantedDate, daysInMonth(y, m)))
}

export const daysFrom = (start: Day, count: number): Day[] => Array.from({ length: count }, (_, i) => addDays(start, i))

export const minDay = (a: Day, b: Day) => (a < b ? a : b)
export const maxDay = (a: Day, b: Day) => (a > b ? a : b)

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Today", "Tomorrow", "Mon 28 Dec", or "Fri 1 Jan 2027" in another year. */
export const dayName = (day: Day, today: Day): string => {
  if (day === today) return 'Today'
  if (day === addDays(today, 1)) return 'Tomorrow'
  const { year, month, date } = parts(day)
  return `${WEEKDAY_NAMES[weekdayOf(day)].slice(0, 3)} ${date} ${MONTH_SHORT[month - 1]}${year === parts(today).year ? '' : ` ${year}`}`
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Friday 18 December". */
export const longDate = (day: Day) => `${WEEKDAY_NAMES[weekdayOf(day)]} ${parts(day).date} ${MONTHS[parts(day).month - 1]}`

/** "4 Dec". */
export const shortDate = (day: Day) => `${parts(day).date} ${MONTH_SHORT[parts(day).month - 1]}`
