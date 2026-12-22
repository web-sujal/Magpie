import { describe, expect, it } from 'vitest'
import { byPosition } from '../order/order'
import { beenAway, planMoveToSomeday, planRollover } from './rollover'

type Row = Parameters<typeof planRollover>[0][number]
const row = (id: string, scheduled_on: string, position: string, extra: Partial<Row> = {}): Row => ({
  id,
  kind: 'task',
  scheduled_on,
  position,
  done_at: null,
  deleted_at: null,
  rolled_from: null,
  ...extra,
})

const apply = (rows: Row[], moves: ReturnType<typeof planRollover>) => rows.map((r) => ({ ...r, ...moves.find((m) => m.id === r.id) }))

const today = '2026-12-12'

describe('rollover', () => {
  const rows = [
    row('wed-1', '2026-12-09', 'a0'),
    row('fri-2', '2026-12-11', 'a1'),
    row('fri-1', '2026-12-11', 'a0'),
    row('fri-done', '2026-12-11', 'a2', { done_at: '2026-12-11T10:00:00Z' }),
    row('sat-1', today, 'a0'),
  ]

  it('lands unfinished past tasks above today, in their old order, marked with the missed day', () => {
    const after = apply(rows, planRollover(rows, today))
    const todayIds = after
      .filter((r) => r.scheduled_on === today && !r.done_at)
      .sort(byPosition)
      .map((r) => r.id)
    expect(todayIds).toEqual(['wed-1', 'fri-1', 'fri-2', 'sat-1'])
    expect(after.find((r) => r.id === 'wed-1')!.rolled_from).toBe('2026-12-09')
    expect(after.find((r) => r.id === 'fri-done')!.scheduled_on).toBe('2026-12-11')
  })

  it('keeps the first missed day when a task rolls again', () => {
    const once = apply(rows, planRollover(rows, today))
    const twice = apply(once, planRollover(once, '2026-12-13'))
    expect(twice.find((r) => r.id === 'wed-1')!.rolled_from).toBe('2026-12-09')
  })

  it('a time stays behind with the day it was for, so nothing buzzes again tomorrow', () => {
    const timed = [row('call', '2026-12-11', 'a0', { at_time: '17:00' }), row('later', today, 'a0', { at_time: '18:00' })]
    const after = apply(timed, planRollover(timed, today))
    expect(after.map((r) => r.at_time)).toEqual([null, '18:00'])
  })

  it('running it twice changes nothing the second time', () => {
    const once = apply(rows, planRollover(rows, today))
    expect(planRollover(once, today)).toEqual([])
  })

  it('two devices planning it get the same rows', () => {
    expect(planRollover([...rows].reverse(), today)).toEqual(planRollover(rows, today))
  })

  it('brings a heading only if it still owns open tasks', () => {
    const withHeadings = [
      row('h-empty', '2026-12-11', 'a0', { kind: 'heading' }),
      row('done', '2026-12-11', 'a1', { done_at: '2026-12-11T09:00:00Z' }),
      row('h-full', '2026-12-11', 'a2', { kind: 'heading' }),
      row('todo', '2026-12-11', 'a3'),
    ]
    expect(planRollover(withHeadings, today).map((m) => m.id)).toEqual(['h-full', 'todo'])
  })

  it('after a long gap it asks first; "move to Someday" puts them at the end of a list', () => {
    expect(beenAway('2026-12-08', today)).toBe(true)
    expect(beenAway('2026-12-09', today)).toBe(false)
    expect(beenAway(null, today)).toBe(false)

    const moves = planMoveToSomeday(rows, today, 'list-1', [{ id: 'x', position: 'a5', done_at: null }])
    expect(moves.map((m) => m.id)).toEqual(['wed-1', 'fri-1', 'fri-2'])
    expect(moves.every((m) => m.list_id === 'list-1' && m.scheduled_on === null && m.position > 'a5')).toBe(true)
  })
})
