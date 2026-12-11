import { WEEKDAYS, type Weekday } from '../dates/dates'
import type { RepeatRule } from './rule'

const DAY_NAMES: Record<string, Weekday> = {
  mon: 'mon',
  monday: 'mon',
  tue: 'tue',
  tues: 'tue',
  tuesday: 'tue',
  wed: 'wed',
  weds: 'wed',
  wednesday: 'wed',
  thu: 'thu',
  thur: 'thu',
  thurs: 'thu',
  thursday: 'thu',
  fri: 'fri',
  friday: 'fri',
  sat: 'sat',
  saturday: 'sat',
  sun: 'sun',
  sunday: 'sun',
}

const WORD_NUMBERS: Record<string, number> = { other: 2, two: 2, three: 3, four: 4, five: 5, six: 6 }

/** Read the words after "every". Returns null when they are not a repeat. */
export const parseRule = (phrase: string): RepeatRule | null => {
  const words = phrase
    .toLowerCase()
    .replace(/[,]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && w !== 'and' && w !== '&')
  if (words.length === 0) return null

  if (words.length === 1) {
    const [w] = words
    if (w === 'day') return { freq: 'day', interval: 1 }
    if (w === 'weekday') return { freq: 'week', interval: 1, weekdays: ['mon', 'tue', 'wed', 'thu', 'fri'] }
    if (w === 'weekend') return { freq: 'week', interval: 1, weekdays: ['sat', 'sun'] }
    if (w === 'week') return { freq: 'week', interval: 1 }
    if (w === 'month') return { freq: 'month', interval: 1 }
    if (w === 'year') return { freq: 'year', interval: 1 }
  }

  // "2 weeks", "other day", "3 months"
  if (words.length === 2) {
    const n = /^\d+$/.test(words[0]) ? Number(words[0]) : WORD_NUMBERS[words[0]]
    const unit = words[1].replace(/s$/, '')
    if (n && n >= 1 && n <= 99 && ['day', 'week', 'month', 'year'].includes(unit)) {
      return { freq: unit as RepeatRule['freq'], interval: n }
    }
  }

  // "mon, thu", "monday and thursday"
  const days = words.map((w) => DAY_NAMES[w])
  if (days.every(Boolean)) {
    const unique = WEEKDAYS.filter((d) => days.includes(d))
    return { freq: 'week', interval: 1, weekdays: unique }
  }

  return null
}

/**
 * Split a typed task into its text and a trailing "every …" repeat.
 * "Water plants every weekend" → text "Water plants", weekly on Sat and Sun.
 * Only a phrase at the end counts, so "every" inside a sentence stays text.
 */
export const parseRepeat = (input: string): { text: string; rule: RepeatRule } | null => {
  const match = /^(.*?)\s*\bevery\s+([a-z0-9 ,&]+?)\s*$/i.exec(input)
  if (!match) return null
  const rule = parseRule(match[2])
  if (!rule || !match[1].trim()) return null
  return { text: match[1].trim(), rule }
}
