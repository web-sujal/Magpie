import { describe, expect, it } from 'vitest'
import { addDays, addMonths, dayOf, diffDays, isDay, startOfWeek, weekdayOf } from './dates'

describe('dates', () => {
  it('uses the local calendar day, not UTC', () => {
    // 23:30 local on the 11th is still the 11th, whatever UTC says.
    expect(dayOf(new Date(2026, 11, 11, 23, 30))).toBe('2026-12-11')
  })

  it('crosses month, year and leap-day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(diffDays('2026-12-11', '2027-01-11')).toBe(31)
  })

  it('clamps month ends instead of spilling into the next month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-02-28', 1, 31)).toBe('2026-03-31')
  })

  it('weeks start on Monday', () => {
    expect(weekdayOf('2026-12-12')).toBe('sat')
    expect(startOfWeek('2026-12-13')).toBe('2026-12-07')
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07')
  })

  it('rejects impossible days', () => {
    expect(isDay('2026-02-29')).toBe(false)
    expect(isDay('2028-02-29')).toBe(true)
    expect(isDay('2026-1-5')).toBe(false)
  })
})
