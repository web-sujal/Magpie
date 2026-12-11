import { describe, expect, it } from 'vitest'
import { formatClock, newDeviceId, observe, parseClock, tick, type ClockState } from './clock'
import { mergeFields, mergePulled } from './merge'

const at = (hhmm: string) => Date.parse(`2026-12-11T${hhmm}:00.000Z`)
const start = (device: string): ClockState => ({ wall: 0, counter: 0, device })

describe('hybrid clock', () => {
  it('never goes backwards, even if the device clock does', () => {
    const a = tick(start('lap'), at('11:00'))
    const b = tick(a, at('10:00')) // clock jumped back an hour
    expect(formatClock(b) > formatClock(a)).toBe(true)
  })

  it('two changes in the same millisecond still sort', () => {
    const a = tick(start('lap'), at('11:00'))
    const b = tick(a, at('11:00'))
    expect(formatClock(b) > formatClock(a)).toBe(true)
  })

  it('after seeing a newer clock, the next local change sorts after it', () => {
    const phone = tick(start('pho'), at('12:00'))
    let laptop = tick(start('lap'), at('11:00'))
    laptop = tick(observe(laptop, formatClock(phone), at('11:01')), at('11:01'))
    expect(formatClock(laptop) > formatClock(phone)).toBe(true)
  })

  it('round-trips and sorts as text', () => {
    const c = formatClock({ wall: at('11:12'), counter: 3, device: 'k7f3a9' })
    expect(c).toBe('2026-12-11T11:12:00.000Z_0003_k7f3a9')
    expect(parseClock(c)).toEqual({ wall: at('11:12'), counter: 3, device: 'k7f3a9' })
    expect(newDeviceId()).toMatch(/^[a-z0-9]{8}$/)
  })
})

describe('per-field merge', () => {
  const c = (hhmm: string, device: string) => `2026-12-11T${hhmm}:00.000Z_0000_${device}`
  const base = { id: 't1', text: 'Buy milk', done_at: null as string | null, clocks: { text: c('10:00', 'L'), done_at: c('10:00', 'L') } }

  it('keeps both a text edit and a tick made offline on two devices', () => {
    const phone = mergeFields(base, { done_at: '2026-12-11T11:10:00Z' }, { done_at: c('11:10', 'P') }).row
    const both = mergeFields(phone, { text: 'Buy oat milk' }, { text: c('11:05', 'L') }).row
    expect(both.text).toBe('Buy oat milk')
    expect(both.done_at).toBe('2026-12-11T11:10:00Z')
  })

  it('the newest made edit wins, whatever order they arrive in', () => {
    const newerFirst = mergeFields(
      mergeFields(base, { text: 'B' }, { text: c('11:12', 'P') }).row,
      { text: 'A' },
      { text: c('11:05', 'L') },
    )
    expect(newerFirst.row.text).toBe('B')
    expect(newerFirst.changed).toBe(false)
  })

  it('pulling keeps local edits the server has not seen yet', () => {
    const local = { ...base, text: 'local, unsent', clocks: { ...base.clocks, text: c('12:00', 'L') } }
    const remote = { ...base, done_at: '2026-12-11T11:10:00Z', clocks: { text: c('11:12', 'P'), done_at: c('11:10', 'P') } }
    const merged = mergePulled(local, remote)
    expect(merged.text).toBe('local, unsent')
    expect(merged.done_at).toBe('2026-12-11T11:10:00Z')
  })
})
