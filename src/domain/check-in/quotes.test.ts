import { describe, expect, it } from 'vitest'
import { addDays, daysFrom } from '../dates/dates'
import { quoteFor, QUOTES } from './quotes'

describe('quotes', () => {
  it('shows every one before any comes back', () => {
    const shown = daysFrom('2026-12-23', QUOTES.length).map(quoteFor)
    expect(new Set(shown).size).toBe(QUOTES.length)
    expect(quoteFor(addDays('2026-12-23', QUOTES.length))).toBe(shown[0])
  })

  it('has no doubles, says who said it, and fits a phone', () => {
    expect(new Set(QUOTES.map(([line]) => line)).size).toBe(QUOTES.length)
    for (const [line, by] of QUOTES) {
      expect(by).toMatch(/,/)
      expect(line.length).toBeLessThan(130)
    }
  })

  it('works on a device whose clock is wrong', () => {
    expect(quoteFor('1999-01-01')).toBeDefined()
  })
})
