import { addDays, dayName, type Day } from '../dates/dates'
import { DAY_NAME, findDates, lastPhrase, MONTH, type Phrase } from '../dates/parse'
import { findTimes, timeLabel, type Time } from '../dates/time'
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
export const parseQuickAdd = (input: string, { today, day, now, stays = false, dismissed = [] }: Options): QuickAdd | null => {
  const plain = tidy(input)
  if (!plain) return null
  const heading = /^#\s+(.+)$/.exec(plain)
  if (heading) return { kind: 'heading', text: heading[1].trim(), day, time: null, repeat: null, marks: [] }

  const ignored = rangesOf(input, dismissed)
  const free = (p: Mark) => !ignored.some((r) => overlaps(r, p))
  const repeats = findRepeats(input).filter(free)
  const dates = findDates(input, today)
  const asTyped: QuickAdd = { kind: 'task', text: plain, day, time: null, repeat: null, marks: [] }
  const time = lastPhrase(
    findTimes(input).filter((t) => free(t) && !NOT_BEFORE.test(input.slice(0, t.start)) && !RANGE_AFTER.test(input.slice(t.end))),
  )
  const result = (found: Phrase[], fields: Partial<QuickAdd>): QuickAdd => {
    const used = time ? [...found, time] : found
    const text = without(input, used)
    // "Tomorrow" alone is a task called Tomorrow, not an empty one.
    return text ? { ...asTyped, ...fields, time: time?.time ?? null, text, marks: used.map(({ start, end }) => ({ start, end })) } : asTyped
  }

  const repeat = lastPhrase(repeats)
  if (repeat && day) {
    const bound = (lead: RegExp) =>
      lastPhrase(
        dates.flatMap((d) => {
          const full = withLead(input, d, lead)
          return full && free(full) && !overlaps(full, repeat) ? [full] : []
        }),
      )
    const from = bound(FROM)
    const first = firstDate(repeat.rule, from?.day ?? day, repeat.on)
    if (!first) return asTyped
    const until = bound(UNTIL)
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
  if (!time) return asTyped
  // A time alone means its next one: today, or tomorrow once it has passed.
  const next = now && time.time <= now ? addDays(today, 1) : today
  return result([], { day: stays || (day && day !== today) ? day : next })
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

/** Short words for what will happen, shown before saving. Null when it is just a task for here. */
export const describeQuickAdd = (parsed: QuickAdd | null, today: Day, here: Day | null): string | null => {
  if (!parsed) return null
  if (parsed.kind === 'heading') return 'Heading'
  if (parsed.marks.length === 0) return null
  const at = parsed.time ? timeLabel(parsed.time) : ''
  if (!parsed.day || (parsed.day === here && !parsed.repeat && at)) return at || null
  const first = `${dayName(parsed.day, today)}${at && `, ${at}`}`
  if (!parsed.repeat) return first
  const { rule, ends_on } = parsed.repeat
  const starts = parsed.day !== here
  const every = `${describeRule(rule, parsed.day)}${at && !starts ? ` at ${at}` : ''}${ends_on ? `, until ${dayName(ends_on, today).replace(/^To/, 'to')}` : ''}`
  // The first day leads: a narrow column cuts off the end.
  return starts ? `${first}, then ${every.replace(/^E/, 'e')}` : every
}
