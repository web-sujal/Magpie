import { describe, expect, it } from 'vitest'
import type { Week } from '@/domain/check-in/check-in'
import { limitReason, smallPrint, verdict } from './copy'

const fri = '2026-12-18'
const days = (...on: string[]) => on.map((day) => ({ day, picked: 4, done: 2 }))
const week = (more: Partial<Week> = {}): Week => ({
  verdict: 'heavy',
  days: days('2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'),
  last: { picked: 26, done: 17 },
  isLastWeek: false,
  picked: 24,
  done: 15,
  limit: { count: 5, within: 0.82, over: 0.4 },
  dayNumber: 40,
  ...more,
})

describe('verdict', () => {
  it('names the days and what was left', () => {
    expect(verdict(week(), false, fri).text).toBe(
      'You’re picking more than your days can take. Monday to Thursday, 9 tasks didn’t get done.',
    )
    expect(verdict(week({ days: days('2026-12-14'), picked: 4, done: 3 }), false, '2026-12-15').text).toContain(
      'Monday, 1 task didn’t get done.',
    )
    expect(verdict(week({ isLastWeek: true }), false, '2026-12-21').text).toContain('Last week, 9 tasks')
  })

  it('says something else once everything is sorted', () => {
    expect(verdict(week(), true, fri).title).toBe('That’s better.')
  })
})

describe('smallPrint', () => {
  it('puts last week beside this one and leaves today out', () => {
    expect(smallPrint(week(), { done: 2, size: 6 })).toBe(
      'Last week by Thursday it was 17 of 26, so it isn’t just this week. Today isn’t counted: 2 of 6 done, and there’s still time.',
    )
    expect(smallPrint(week({ last: { picked: 0, done: 0 } }), { done: 2, size: 2 })).toBe('Today isn’t counted: 2 of 2 done.')
    expect(smallPrint(week({ last: { picked: 0, done: 0 } }), { done: 0, size: 0 })).toBe('')
  })
})

describe('limitReason', () => {
  it('gives your own numbers, or says it is a guess', () => {
    expect(limitReason(week().limit)).toBe('Your days with up to 5 tasks end 82% done. Fuller ones, 40%.')
    expect(limitReason({ count: 5, within: null, over: null })).toContain('careful guess')
  })
})
