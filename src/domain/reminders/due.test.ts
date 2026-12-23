import { describe, expect, it } from 'vitest'
import { occurrenceId } from '../repeat/occurrences'
import { dueNotices, type DueInput, type DueTask } from './due'

// Tuesday 22 Dec 2026 in Kolkata, 5:30 ahead of UTC.
const TODAY = '2026-12-22'
const local = (hhmm: string, day = TODAY) => new Date(`${day}T${hhmm}:00+05:30`)
const clock = (hhmm: string, day = TODAY) => `${local(hhmm, day).toISOString()}_0000_lap`
const early = clock('07:00')

const task = (over: Partial<DueTask> = {}): DueTask => ({
  id: 'bank',
  kind: 'task',
  text: 'Call the bank',
  scheduled_on: TODAY,
  at_time: '17:00',
  done_at: null,
  series_id: null,
  occurrence_on: null,
  clocks: { at_time: early, scheduled_on: early },
  ...over,
})
const settings = (morning = true, night = true, tasks = true): DueInput['settings'] => [
  { key: 'remindTasks', value: tasks, clocks: { value: early } },
  { key: 'remindMorning', value: { on: morning, at: '08:30' }, clocks: { value: early } },
  { key: 'remindNight', value: { on: night, at: '21:30' }, clocks: { value: early } },
]
const input = (over: Partial<DueInput> = {}): DueInput => ({
  timezone: 'Asia/Calcutta',
  since: local('06:00').toISOString(),
  tasks: [task()],
  series: [],
  taken: [],
  settings: settings(),
  sent: [],
  ...over,
})
const at = (hhmm: string, over: Partial<DueInput> = {}, day = TODAY) => dueNotices(input(over), local(hhmm, day))

describe('a task’s time', () => {
  it('comes at its minute on the device’s own clock, not before', () => {
    expect(at('16:59')).toEqual([])
    expect(at('17:00')).toMatchObject([
      { keys: ['task:bank:2026-12-22T17:00'], title: 'Call the bank', body: 'It’s 5pm, whenever you’re ready.', task: { id: 'bank' } },
    ])
    expect(dueNotices(input({ timezone: 'Europe/London' }), local('17:00'))).toEqual([])
  })

  it('still comes after a missed run, for two hours, and says so kindly', () => {
    expect(at('17:01')).toHaveLength(1)
    expect(at('18:30')[0].body).toBe('This one was for 5pm. Still good whenever you are.')
    expect(at('18:59')).toHaveLength(1)
    expect(at('19:00')).toEqual([])
  })

  it('is held for an offline phone only as long as it still helps', () => {
    expect(at('17:00')[0].ttl).toBe(120)
    expect(at('18:30')[0].ttl).toBe(30)
  })

  it('comes once per device', () => {
    expect(at('17:01', { sent: ['task:bank:2026-12-22T17:00'] })).toEqual([])
  })

  it('comes again when moved to a later time', () => {
    expect(at('18:00', { tasks: [task({ at_time: '18:00' })], sent: ['task:bank:2026-12-22T17:00'] })).toHaveLength(1)
  })

  it('stays quiet when the task is done, or the time had passed when it was planned', () => {
    expect(at('17:00', { tasks: [task({ done_at: '2026-12-22T10:00:00Z' })] })).toEqual([])
    expect(at('17:30', { tasks: [task({ clocks: { at_time: clock('17:20'), scheduled_on: early } })] })).toEqual([])
    expect(at('17:30', { tasks: [task({ clocks: { at_time: early, scheduled_on: clock('17:20') } })] })).toEqual([])
  })

  it('stays quiet when task reminders are off, or were turned on afterwards', () => {
    expect(at('17:00', { settings: settings(true, true, false) })).toEqual([])
    expect(at('17:30', { since: local('17:10').toISOString() })).toEqual([])
  })

  it('works across midnight', () => {
    expect(at('00:20', { tasks: [task({ at_time: '23:50' })] }, '2026-12-23')).toMatchObject([{ keys: ['task:bank:2026-12-22T23:50'] }])
  })

  it('more than three at once become one notification without buttons', () => {
    const tasks = ['a', 'b', 'c', 'd'].map((id) => task({ id, text: `Task ${id}` }))
    expect(at('17:00', { tasks: tasks.slice(0, 3) })).toHaveLength(3)
    const [only, ...rest] = at('17:00', { tasks })
    expect(rest).toEqual([])
    expect(only).toMatchObject({ title: 'Four little things for now', body: 'Task a, Task b, Task c, Task d' })
    expect(only.keys).toHaveLength(4)
    expect(only.task).toBeUndefined()
  })
})

describe('repeats nobody has opened yet', () => {
  const gym = {
    id: '5d2f3f6e-1c57-4a53-9f43-0e6f6d1f1c11',
    rule: { freq: 'week' as const, interval: 1, weekdays: ['tue' as const, 'thu' as const] },
    starts_on: '2026-12-15',
    ends_on: null,
    text: 'Gym',
    at_time: '07:30',
    clocks: { at_time: clock('07:00', '2026-12-15') },
  }

  it('come on their days, as the same task the app would make', () => {
    const [notice] = at('07:30', { tasks: [], series: [gym] })
    expect(notice).toMatchObject({
      title: 'Gym',
      task: { id: occurrenceId(gym.id, TODAY), series_id: gym.id, occurrence_on: TODAY },
    })
    expect(at('07:30', { tasks: [], series: [gym], since: local('06:00').toISOString() }, '2026-12-23')).toEqual([])
  })

  it('stay quiet on a day that was deleted or moved', () => {
    expect(at('07:30', { tasks: [], series: [gym], taken: [{ series_id: gym.id, occurrence_on: TODAY }] })).toEqual([])
  })
})

describe('the daily notes', () => {
  const morning = (tasks: DueTask[]) => at('08:30', { tasks })[0]

  it('morning says how the day looks', () => {
    expect(morning([])).toMatchObject({ title: 'Good morning', body: 'Nothing planned today. Enjoy the space.', day: TODAY })
    expect(morning([task()]).body).toBe('Just one thing today: Call the bank')
    expect(morning([task(), task({ id: 'b' }), task({ id: 'c', done_at: 'x' }), task({ id: 'd', kind: 'heading' })]).body).toBe(
      'Two things today. Come have a look.',
    )
  })

  it('morning counts yesterday’s leftovers, but not an old pile', () => {
    expect(morning([task(), task({ id: 'b', scheduled_on: '2026-12-21' }), task({ id: 'c', scheduled_on: '2026-12-10' })]).body).toBe(
      'Two things today. Come have a look.',
    )
  })

  it('night invites planning tomorrow, and opens it', () => {
    const night = (tasks: DueTask[]) => at('21:30', { tasks })[0]
    expect(night([task()])).toMatchObject({
      title: 'How was today?',
      body: 'Whatever’s left can wait. Want to give tomorrow a little shape?',
      day: '2026-12-23',
    })
    expect(night([task({ scheduled_on: '2026-12-23' })]).body).toBe('Tomorrow has one thing so far. Want a look?')
    expect(night([task({ done_at: 'x' })]).body).toBe('Everything’s done. Sleep well. Want to give tomorrow a little shape?')
  })

  it('counts a daily task once when yesterday’s was missed, opened or not', () => {
    const gym = {
      id: '5d2f3f6e-1c57-4a53-9f43-0e6f6d1f1c11',
      rule: { freq: 'day' as const, interval: 1 },
      starts_on: TODAY,
      ends_on: null,
      text: 'Gym',
      at_time: null,
      clocks: {},
    }
    const fresh = at('08:30', { tasks: [], series: [gym] })
    const running = { ...gym, starts_on: '2026-12-01' }
    expect(at('08:30', { tasks: [], series: [running] })).toEqual(fresh)
    const missed = task({
      id: 'gym',
      text: 'Gym',
      scheduled_on: '2026-12-21',
      at_time: null,
      series_id: gym.id,
      occurrence_on: '2026-12-21',
    })
    const taken = [{ series_id: gym.id, occurrence_on: '2026-12-21' }]
    expect(at('08:30', { tasks: [missed], series: [running], taken })).toEqual(fresh)
  })

  it('counts a weekly goal today while turns are left, and never for tomorrow', () => {
    const goal = {
      id: '5d2f3f6e-1c57-4a53-9f43-0e6f6d1f1c12',
      rule: { freq: 'week' as const, interval: 1, times: 1 },
      starts_on: '2026-12-21',
      ends_on: null,
      text: 'Meditate',
      at_time: null,
      clocks: {},
    }
    expect(at('08:30', { tasks: [], series: [goal] })[0].body).toBe('Just one thing today: Meditate')
    const done = task({ scheduled_on: '2026-12-21', done_at: 'x', series_id: goal.id, occurrence_on: '2026-12-21' })
    expect(at('08:30', { tasks: [done], series: [goal] })[0].body).toBe('Nothing planned today. Enjoy the space.')
    expect(at('21:30', { tasks: [], series: [goal] })[0].body).toBe('Whatever’s left can wait. Want to give tomorrow a little shape?')
  })

  it('each comes once a day, and only while switched on', () => {
    expect(at('08:31', { sent: [`remindMorning:${TODAY}`] })).toEqual([])
    expect(at('08:30', { settings: settings(false, false) })).toEqual([])
    expect(at('08:30', { settings: [] })).toEqual([])
  })
})
