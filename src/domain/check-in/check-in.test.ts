import { describe, expect, it } from 'vitest'
import { addDays, type Day } from '../dates/dates'
import { DEFAULTS, type Series, type Task } from '../tasks/types'
import { dayLimit, lookAtWeek, missedAfter, stuckTasks, tally, type DayTally } from './check-in'

const fri = '2026-12-18'
let n = 0
const task = (fields: Partial<Task>): Task =>
  ({ ...DEFAULTS.tasks, id: `t${++n}`, created_at: '2026-10-01T09:00:00Z', updated_at: '', clocks: {}, text: 'x', ...fields }) as Task
/** `picked` tasks on a day, the first `done` of them finished. */
const dayOfTasks = (day: Day, picked: number, done: number) =>
  Array.from({ length: picked }, (_, i) => task({ scheduled_on: day, done_at: i < done ? `${day}T10:00:00Z` : null }))
const days = (sizes: [number, number][]): DayTally[] => sizes.map(([picked, done], i) => ({ day: addDays('2026-11-01', i), picked, done }))
const times = (count: number, size: [number, number]) => Array.from({ length: count }, () => size)

describe('missedAfter', () => {
  const on = (day: Day, extra: Partial<Task> = {}) => task({ scheduled_on: day, ...extra })

  it('remembers a day once it started, oldest first and only once', () => {
    expect(missedAfter(on('2026-12-17'), fri, fri)).toEqual(['2026-12-17'])
    expect(missedAfter(on(fri), '2026-12-19', fri)).toEqual([fri])
    expect(missedAfter(on('2026-12-17', { missed_on: ['2026-12-15'] }), null, fri)).toEqual(['2026-12-15', '2026-12-17'])
    expect(missedAfter(on('2026-12-17', { missed_on: ['2026-12-17'] }), fri, fri)).toBeNull()
  })

  it('costs nothing before the day starts, when done, or for something only added today', () => {
    expect(missedAfter(on('2026-12-19'), '2026-12-21', fri)).toBeNull()
    expect(missedAfter(on('2026-12-17', { done_at: 'x' }), fri, fri)).toBeNull()
    expect(missedAfter(on('2026-12-17', { kind: 'heading' }), fri, fri)).toBeNull()
    expect(missedAfter(on(fri, { created_at: `${fri}T09:00:00` }), '2026-12-19', fri)).toBeNull()
  })
})

describe('tally', () => {
  it('counts a task on every day it was promised for, and dropping it later does not rewrite the past', () => {
    const moved = task({ scheduled_on: '2026-12-16', done_at: 'x', missed_on: ['2026-12-14', '2026-12-15'] })
    const dropped = task({ scheduled_on: '2026-12-16', deleted_at: 'x', missed_on: ['2026-12-14'] })
    expect(tally([moved, dropped], [], ['2026-12-14', '2026-12-15', '2026-12-16'], fri)).toEqual([
      { day: '2026-12-14', picked: 2, done: 0 },
      { day: '2026-12-15', picked: 1, done: 0 },
      { day: '2026-12-16', picked: 1, done: 1 },
    ])
  })

  it('counts past days of a repeat that were never touched, and not twice when one was', () => {
    const gym = { id: 's', rule: { freq: 'day', interval: 1 }, starts_on: '2026-12-16', ends_on: null, deleted_at: null } as Series
    const done = task({ series_id: 's', occurrence_on: '2026-12-17', scheduled_on: '2026-12-17', done_at: 'x' })
    expect(tally([done], [gym], ['2026-12-15', '2026-12-16', '2026-12-17', fri], fri).map((d) => [d.picked, d.done])).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ])
  })
})

describe('a weekly goal in the tally', () => {
  const goal = {
    id: 'g',
    rule: { freq: 'week', interval: 1, times: 3 },
    starts_on: '2026-12-07',
    ends_on: null,
    deleted_at: null,
    created_at: '2026-12-01T09:00:00Z',
  } as Series
  const week = Array.from({ length: 7 }, (_, i) => addDays('2026-12-07', i))
  const done = task({ series_id: 'g', occurrence_on: '2026-12-07', scheduled_on: '2026-12-10', done_at: 'x' })
  const open = task({ series_id: 'g', occurrence_on: '2026-12-08', scheduled_on: '2026-12-11' })
  const picked = (series: Series, today: Day) => tally([done, open], [series], week, today).map((d) => d.picked)

  it('counts where it was done, and what is left only once the week is over', () => {
    expect(picked(goal, '2026-12-13')).toEqual([0, 0, 0, 1, 0, 0, 0])
    expect(picked(goal, '2026-12-14')).toEqual([0, 0, 0, 1, 0, 0, 2])
  })

  it('asks nothing of the week it was added in', () => {
    expect(picked({ ...goal, created_at: '2026-12-10T09:00:00Z' }, '2026-12-14')).toEqual([0, 0, 0, 1, 0, 0, 0])
  })
})

describe('dayLimit', () => {
  it('is the size after which days stop getting finished', () => {
    const history = days([...times(4, [3, 3]), ...times(4, [5, 4]), ...times(4, [6, 4]), ...times(4, [7, 4]), ...times(4, [9, 3])])
    const limit = dayLimit(history)
    expect(limit.count).toBe(5)
    expect(limit.within).toBeCloseTo(28 / 32)
    expect(limit.over).toBeCloseTo(44 / 88)
  })

  it('is 5 until there are enough days, and never punishes someone who plans little', () => {
    expect(dayLimit([]).count).toBe(5)
    expect(dayLimit(days([[8, 1]])).count).toBe(5)
    expect(dayLimit(days(times(20, [2, 2]))).count).toBe(5)
  })

  it('grows with days you finish', () => {
    expect(dayLimit(days(times(5, [8, 7]))).count).toBe(8)
  })
})

describe('lookAtWeek', () => {
  const old = task({ scheduled_on: '2026-11-02', done_at: 'x' })
  const week = (sizes: [number, number][], today = fri) =>
    lookAtWeek([old, ...sizes.flatMap(([p, d], i) => dayOfTasks(addDays('2026-12-14', i), p, d))], [], today)

  it('says too much when a lot was picked and a good part left', () => {
    const w = week([
      [8, 3],
      [5, 4],
      [6, 4],
      [5, 4],
    ])
    expect([w.verdict, w.done, w.picked, w.days.length]).toEqual(['heavy', 15, 24, 4])
  })

  it('tells a slow week from a full one, and a steady one from a strong one', () => {
    expect(week(times(4, [2, 1])).verdict).toBe('slow')
    expect(week(times(4, [4, 3])).verdict).toBe('steady')
    expect(week(times(4, [5, 5])).verdict).toBe('strong')
    expect(week([]).verdict).toBe('quiet')
  })

  it('never judges today', () => {
    const w = lookAtWeek([old, ...dayOfTasks('2026-12-17', 4, 4), ...dayOfTasks(fri, 6, 0)], [], fri)
    expect([w.verdict, w.picked]).toEqual(['strong', 4])
  })

  it('on a Monday looks at all of last week', () => {
    const w = week(times(7, [4, 4]), '2026-12-21')
    expect([w.isLastWeek, w.picked, w.days.length]).toEqual([true, 28, 7])
  })

  it('waits a week before saying anything', () => {
    expect(lookAtWeek([], [], fri)).toMatchObject({ verdict: 'first', dayNumber: 1 })
    expect(lookAtWeek(dayOfTasks('2026-12-16', 9, 0), [], fri)).toMatchObject({ verdict: 'first', dayNumber: 3 })
  })
})

describe('stuckTasks', () => {
  it('finds open tasks missed three times or more, until they are decided on', () => {
    const missed = (count: number, extra: Partial<Task> = {}) =>
      task({ scheduled_on: fri, missed_on: Array.from({ length: count }, (_, i) => addDays('2026-12-01', i)), ...extra })
    const four = missed(4)
    const six = missed(6, { settled_at_miss: 5 })
    const all = [four, six, missed(2), missed(4, { settled_at_miss: 4 }), missed(5, { done_at: 'x' }), missed(5, { scheduled_on: null })]
    expect(stuckTasks(all)).toEqual([six, four])
  })
})
