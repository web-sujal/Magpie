import { addDays, dayName, type Day } from '../dates/dates'
import { DAY_NAME, findDates, findMonths, lastPhrase, MONTH, type Phrase } from '../dates/parse'
import { findSoon, findTimes, findUnclearHours, momentOf, timeLabel, type Time, type TimePhrase } from '../dates/time'
import { findRepeats } from '../repeat/parse'
import { describeRule, firstDate, type RepeatRule } from '../repeat/rule'
import { LIMITS } from './types'

/** A part of the typed text that was understood, for highlighting it while typing. */
export type Mark = { start: number; end: number }

export type QuickAdd = {
  kind: 'heading' | 'task'
  text: string
  /** The day it goes to: the typed one, or the day it was typed on. Null in a Someday list. */
  day: Day | null
  /** When to be reminded, if a time was typed. */
  time: Time | null
  /** Further times, as in "8am and 8pm". Each one becomes a task of its own. */
  also: Time[]
  repeat: { rule: RepeatRule; ends_on: Day | null } | null
  marks: Mark[]
}

type Options = {
  today: Day
  /** The day it is typed on. Null in a Someday list, where nothing can repeat. */
  day: Day | null
  /** The time now. A time typed alone that has already passed today means tomorrow. */
  now?: Time
  /** Editing a task that is on a day: a time typed alone changes only its time. */
  stays?: boolean
  /** Editing one task, which has one time: "8am and 8pm" stays text. */
  editing?: boolean
  /** Phrases turned back into plain text with Backspace. */
  dismissed?: readonly string[]
}

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, LIMITS.taskText)

/** "on", "by" and friends belong to the date and leave with it. */
const LEAD = /(?<![^\s(])(?:(?:starting|beginning|due|scheduled)(?:\s+(?:on|by|for|from))?|on|by|for)\s+$/i
const FROM = /(?<![^\s(])(?:starting|beginning|from)(?:\s+(?:on|from))?\s+$/i
const UNTIL = /(?<![^\s(])(?:until|till|til|up\s*to|ending)(?:\s+on)?\s+$/i
/** "before friday", "since monday", "last friday", "Good Friday" and ranges are not a day to do it on. */
const NOT_BEFORE =
  /(?<![^\s(])(?:before|after|since|until|till|til|from|to|or|and|between|through|than|last|past|previous|every|each|black|good|cyber)\s+$/i
const NOT_AFTER = new RegExp(`^\\s*(?:to|or|and|through|till|until|-|–)\\s*(?:${DAY_NAME}|${MONTH}|\\d|today|tomorrow)(?![a-z])`, 'i')

/** "5pm to 6pm" is a length of time, not a moment to be reminded at. */
const RANGE_AFTER = /^\s*(?:to|till|until|-|–)\s*\d/i

/** "8am, 2pm and 8pm" is all of them; "8am or 8pm" is not decided yet, so it is none. */
const AND = /^\s*(?:,\s*(?:and\s+)?|and\s+|&\s*|\/\s*)$/i
const OR = /^\s*,?\s*or\s+$/i

type TimesPhrase = Phrase & { times: Time[] }

/** Times written as one list become one phrase. */
const groupTimes = (text: string, found: TimePhrase[], editing: boolean): TimesPhrase[] => {
  const groups: (TimesPhrase & { unsure: boolean })[] = []
  for (const { time, ...at } of found) {
    const last = groups.at(-1)
    const between = last ? text.slice(last.end, at.start) : ''
    if (last && (AND.test(between) || OR.test(between))) {
      last.end = at.end
      last.unsure ||= OR.test(between)
      if (!last.times.includes(time)) last.times.push(time)
    } else groups.push({ ...at, times: [time], unsure: false })
  }
  return groups.filter((g) => !g.unsure && !(editing && g.times.length > 1)).map(({ unsure: _, ...g }) => ({ ...g, times: g.times.sort() }))
}

/** "mon, wed, fri" without "every" could mean anything, so it stays text instead of losing its last day. */
const DAY_LIST = { before: new RegExp(`(?<![^\\s(])${DAY_NAME}\\s*[,&/]?\\s*$`, 'i'), day: new RegExp(`^${DAY_NAME}$`, 'i') }

const overlaps = (a: Mark, b: Mark) => a.start < b.end && b.start < a.end

const rangesOf = (text: string, phrases: readonly string[]): Mark[] => {
  const lower = text.toLowerCase()
  return phrases.flatMap((p) => {
    const found: Mark[] = []
    for (let at = lower.indexOf(p); p && at !== -1; at = lower.indexOf(p, at + p.length)) found.push({ start: at, end: at + p.length })
    return found
  })
}

/** Include the words before the phrase that match `lead`. Null when they do not. */
const withLead = <T extends Phrase>(text: string, found: T, lead: RegExp): T | null => {
  const words = lead.exec(text.slice(0, found.start))
  return words && { ...found, start: words.index }
}

/** The text without its understood phrases, and without the commas and brackets they leave behind. */
const without = (text: string, phrases: Phrase[]) => {
  let out = text
  for (const p of [...phrases].sort((a, b) => b.start - a.start)) out = `${out.slice(0, p.start)} ${p.keep} ${out.slice(p.end)}`
  return tidy(
    out
      .replace(/\(\s*\)/g, ' ')
      .replace(/\s+([.,!?;:)])/g, '$1')
      .replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, ''),
  )
}

/**
 * What typed text will create, or null for nothing.
 * "# Errands" → heading. "Call the bank tomorrow" → a task for tomorrow.
 * "Gym every mon, thu" → a repeat whose first one is on the next Monday or Thursday.
 */
export const parseQuickAdd = (
  input: string,
  { today, day, now, stays = false, editing = false, dismissed = [] }: Options,
): QuickAdd | null => {
  const plain = tidy(input)
  if (!plain) return null
  const heading = /^#\s+(.+)$/.exec(plain)
  if (heading) return { kind: 'heading', text: heading[1].trim(), day, time: null, also: [], repeat: null, marks: [] }

  const ignored = rangesOf(input, dismissed)
  const free = (p: Mark) => !ignored.some((r) => overlaps(r, p))
  const repeats = findRepeats(input).filter(free)
  const dates = findDates(input, today)
  const asTyped: QuickAdd = { kind: 'task', text: plain, day, time: null, also: [], repeat: null, marks: [] }
  const when = lastPhrase(
    groupTimes(input, findTimes(input), editing).filter(
      (t) => free(t) && !NOT_BEFORE.test(input.slice(0, t.start)) && !RANGE_AFTER.test(input.slice(t.end)),
    ),
  )
  const result = (found: Phrase[], fields: Partial<QuickAdd>): QuickAdd => {
    const used = when ? [...found, when] : found
    const [time = null, ...also] = when?.times ?? []
    const text = without(input, used)
    // "Tomorrow" alone is a task called Tomorrow, not an empty one.
    return text ? { ...asTyped, time, also, ...fields, text, marks: used.map(({ start, end }) => ({ start, end })) } : asTyped
  }

  const repeat = lastPhrase(repeats)
  if (repeat && day) {
    const months = findMonths(input, today)
    const bound = (lead: RegExp, edge: 'from' | 'until') =>
      lastPhrase(
        [...dates, ...months.map((m) => ({ ...m, day: m[edge] }))].flatMap((d) => {
          const full = withLead(input, d, lead)
          return full && free(full) && !overlaps(full, repeat) ? [full] : []
        }),
      )
    const from = bound(FROM, 'from')
    const first = firstDate(repeat.rule, from?.day ?? day, repeat.on)
    if (!first) return asTyped
    const until = bound(UNTIL, 'until')
    const ends = until && until.day >= first ? until : undefined
    return result(
      [repeat, from, ends].filter((p) => p !== undefined),
      {
        day: first,
        repeat: { rule: repeat.rule, ends_on: ends?.day ?? null },
      },
    )
  }

  const date = lastPhrase(
    dates.flatMap((d) => {
      if (DAY_LIST.day.test(input.slice(d.start, d.end)) && DAY_LIST.before.test(input.slice(0, d.start))) return []
      const full = withLead(input, d, LEAD) ?? (NOT_BEFORE.test(input.slice(0, d.start)) ? null : d)
      return full && free(full) && !NOT_AFTER.test(input.slice(d.end)) && !repeats.some((r) => overlaps(r, full)) ? [full] : []
    }),
  )
  if (date) return result([date], { day: date.day })
  if (!when) {
    const soon = lastPhrase(
      findSoon(input, momentOf(today, now ?? '00:00')).filter(
        (s) => free(s) && !NOT_BEFORE.test(input.slice(0, s.start)) && !repeats.some((r) => overlaps(r, s)),
      ),
    )
    return soon && !repeat ? result([soon], { day: soon.day, time: soon.time }) : asTyped
  }
  // A time alone means its next one: today, or tomorrow once it has passed. Several stay together while one is still ahead.
  const next = now && when.times.at(-1)! <= now ? addDays(today, 1) : today
  return result([], { day: stays || (day && day !== today) ? day : next })
}

/**
 * "Dentist tomorrow at 5": a time that needs an answer, with the text each answer
 * gives. Only where a time would end the sentence, so "look at 3 options" is left alone.
 */
export const unclearTime = (input: string, parsed: QuickAdd | null) => {
  if (parsed?.kind !== 'task' || parsed.time) return null
  const found = findUnclearHours(input).findLast(({ start, end }) => {
    const rest = end + /^[\s,]*/.exec(input.slice(end))![0].length
    return (
      (rest === input.length || parsed.marks.some((m) => m.start === rest)) &&
      !NOT_BEFORE.test(input.slice(0, start)) &&
      !parsed.marks.some((m) => overlaps(m, { start, end }))
    )
  })
  return (
    found && {
      choices: ['am', 'pm'].map((half) => ({
        label: `${found.hour}${half}`,
        value: `${input.slice(0, found.end)}${half}${input.slice(found.end)}`,
      })),
    }
  )
}

/** The understood phrases, as they are remembered once dismissed. */
export const phrasesOf = (input: string, marks: readonly Mark[]) => marks.map((m) => input.slice(m.start, m.end).toLowerCase())

/** Every phrase that could be understood, so text that was saved before stays as it is when edited. */
export const allPhrases = (input: string, options: Omit<Options, 'dismissed'>): string[] => {
  const seen: string[] = []
  for (;;) {
    const marks = parseQuickAdd(input, { ...options, dismissed: seen })?.marks ?? []
    if (marks.length === 0) return seen
    seen.push(...phrasesOf(input, marks))
  }
}

const describe = (parsed: QuickAdd, at: string, today: Day, here: Day | null): string | null => {
  const { day } = parsed
  if (!day || (day === here && !parsed.repeat && at)) return at || null
  const first = `${dayName(day, today)}${at && `, ${at}`}`
  if (!parsed.repeat) return first
  const { rule, ends_on } = parsed.repeat
  const starts = day !== here
  const every = `${describeRule(rule, day)}${at && !starts ? ` at ${at}` : ''}${ends_on ? `, until ${dayName(ends_on, today).replace(/^To/, 'to')}` : ''}`
  // The first day leads: a narrow column cuts off the end.
  return starts ? `${first}, then ${every.replace(/^E/, 'e')}` : every
}

/** Short words for what will happen, shown before saving. Null when it is just a task for here. */
export const describeQuickAdd = (parsed: QuickAdd | null, today: Day, here: Day | null): string | null => {
  if (!parsed) return null
  if (parsed.kind === 'heading') return 'Heading'
  if (parsed.marks.length === 0) return null
  const times = parsed.time ? [parsed.time, ...parsed.also].map(timeLabel) : []
  const at = times.join(', ').replace(/, (?=[^,]*$)/, ' and ')
  const words = describe(parsed, at, today, here)
  return words && times.length > 1 ? `${words}: ${times.length} tasks` : words
}
