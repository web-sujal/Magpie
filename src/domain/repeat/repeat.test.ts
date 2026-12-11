import { describe, expect, it } from 'vitest'
import { missedToKeep, occurrenceId, project, takenKey } from './occurrences'
import { parseRepeat } from './parse'
import { describeRule, latestBefore, nextDates, type SeriesDates } from './rule'

const s = (rule: SeriesDates['rule'], starts_on: string, ends_on: string | null = null) => ({ rule, starts_on, ends_on })
const live = (id: string, dates: SeriesDates) => ({ id, deleted_at: null, ...dates })

describe('parsing typed repeats', () => {
  it.each([
    ['Stretch every day', { freq: 'day', interval: 1 }, 'Every day'],
    ['Standup every weekday', { freq: 'week', interval: 1, weekdays: ['mon', 'tue', 'wed', 'thu', 'fri'] }, 'Every weekday'],
    ['Water plants every weekend', { freq: 'week', interval: 1, weekdays: ['sat', 'sun'] }, 'Every weekend'],
    ['Bins every 2 weeks', { freq: 'week', interval: 2 }, 'Every 2 weeks'],
    ['Gym every mon, thu', { freq: 'week', interval: 1, weekdays: ['mon', 'thu'] }, 'Every Mon and Thu'],
    ['Gym every Thursday and Monday', { freq: 'week', interval: 1, weekdays: ['mon', 'thu'] }, 'Every Mon and Thu'],
    ['Rent every month', { freq: 'month', interval: 1 }, 'Every month'],
    ['Taxes every year', { freq: 'year', interval: 1 }, 'Every year'],
  ])('%s', (input, rule, hint) => {
    const parsed = parseRepeat(input)
    expect(parsed?.rule).toEqual(rule)
    expect(parsed?.text).toBe(input.replace(/\s+every .*$/i, ''))
    expect(describeRule(parsed!.rule)).toBe(hint)
  })

  it('leaves "every" inside a sentence alone', () => {
    expect(parseRepeat('Read every chapter of the book')).toBeNull()
    expect(parseRepeat('every day')).toBeNull() // nothing left to do
  })
})

describe('next dates', () => {
  it('monthly on the 31st uses the last day of shorter months', () => {
    expect(nextDates(s({ freq: 'month', interval: 1 }, '2026-01-31'), '2026-01-31', 3)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31'])
  })

  it('yearly on 29 Feb falls on 28 Feb in other years', () => {
    expect(nextDates(s({ freq: 'year', interval: 1 }, '2028-02-29'), '2028-03-01', 2)).toEqual(['2029-02-28', '2030-02-28'])
  })

  it('every 2 weeks keeps the start weekday and skips odd weeks', () => {
    expect(nextDates(s({ freq: 'week', interval: 2 }, '2026-12-12'), '2026-12-12', 3)).toEqual(['2026-12-12', '2026-12-26', '2027-01-09'])
  })

  it('every weekend gives Saturday and Sunday', () => {
    expect(nextDates(s({ freq: 'week', interval: 1, weekdays: ['sat', 'sun'] }, '2026-12-12'), '2026-12-14', 3)).toEqual([
      '2026-12-19',
      '2026-12-20',
      '2026-12-26',
    ])
  })

  it('stops at the end date', () => {
    expect(nextDates(s({ freq: 'day', interval: 1 }, '2026-12-10', '2026-12-12'), '2026-12-11', 5)).toEqual(['2026-12-11', '2026-12-12'])
  })

  it('finds the latest occurrence before a day', () => {
    expect(latestBefore(s({ freq: 'week', interval: 1, weekdays: ['sat'] }, '2026-11-07'), '2026-12-14')).toBe('2026-12-12')
  })
})

describe('occurrences', () => {
  const weekend = live('s1', s({ freq: 'week', interval: 1, weekdays: ['sat', 'sun'] }, '2026-12-12'))

  it('two devices derive the same id for the same occurrence', () => {
    expect(occurrenceId('s1', '2026-12-12')).toBe(occurrenceId('s1', '2026-12-12'))
    expect(occurrenceId('s1', '2026-12-12')).not.toBe(occurrenceId('s1', '2026-12-13'))
  })

  it('shows future ones only, never past days', () => {
    const shown = project([weekend], ['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-13', new Set())
    expect(shown.map((p) => p.occurrence_on)).toEqual(['2026-12-13'])
  })

  it('a deleted or moved occurrence never comes back', () => {
    const taken = new Set([takenKey('s1', '2026-12-13')]) // moved to Monday, or deleted
    expect(project([weekend], ['2026-12-13'], '2026-12-13', taken)).toEqual([])
  })

  it('keeps only the latest missed one, and none when today has its own', () => {
    const weekly = live('w', s({ freq: 'week', interval: 1, weekdays: ['sat'] }, '2026-10-03'))
    // Away for a month: only Sat 12 Dec is kept, not five Saturdays.
    expect(missedToKeep([weekly], '2026-12-14', new Set()).map((p) => p.occurrence_on)).toEqual(['2026-12-12'])
    // Done already: nothing to keep.
    expect(missedToKeep([weekly], '2026-12-14', new Set([takenKey('w', '2026-12-12')]))).toEqual([])
    // Daily: today has its own, so yesterday's is dropped.
    const daily = live('d', s({ freq: 'day', interval: 1 }, '2026-12-01'))
    expect(missedToKeep([daily], '2026-12-14', new Set())).toEqual([])
  })
})
