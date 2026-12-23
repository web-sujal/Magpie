// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { occurrenceId } from '@/domain/repeat/occurrences'
import type { RepeatRule } from '@/domain/repeat/rule'
import type { Change } from '@/domain/sync/merge'
import type { DevicePort, DueDevice, PushOutcome, ReminderPort, StorePort } from './ports'
import { actOnTask, runReminders } from './reminders'

const NOW = new Date('2026-12-22T17:00:00Z')
const before = '2026-12-22T07:00:00.000Z_0000_lap'

/** The waiting line in memory, with the same rules as the database functions. */
const line = (ids: string[]) => {
  const sent = new Map(ids.map((id) => [id, new Set<string>()]))
  const claimed = new Set<string>()
  const port: ReminderPort = {
    due: async () =>
      [...sent].map(([id, keys]): DueDevice => ({
        device: { id, endpoint: `https://push.test/${id}`, p256dh: 'k', auth: 'a' },
        timezone: 'UTC',
        since: '2026-12-01T00:00:00Z',
        tasks: [
          {
            id: 'bank',
            kind: 'task',
            text: 'Call the bank',
            scheduled_on: '2026-12-22',
            at_time: '17:00',
            done_at: null,
            series_id: null,
            occurrence_on: null,
            clocks: { at_time: before },
          },
        ],
        series: [],
        taken: [],
        settings: [{ key: 'remindTasks', value: true, clocks: { value: before } }],
        sent: [...keys],
      })),
    claim: async (id, keys) => keys.filter((k) => !claimed.has(id + k) && !sent.get(id)!.has(k) && claimed.add(id + k)),
    finish: async (id, keys, ok) => keys.forEach((k) => (claimed.delete(id + k), ok && sent.get(id)!.add(k))),
    forget: async (id) => void sent.delete(id),
  }
  return { port, sent }
}

describe('one run of the timer', () => {
  const run = async (outcomes: PushOutcome[], devices = ['phone']) => {
    const { port, sent } = line(devices)
    const pushed: string[] = []
    const push = async (to: { endpoint: string }) => (pushed.push(to.endpoint), outcomes.shift() ?? 'sent')
    return { port, sent, pushed, tick: (now = NOW) => runReminders(port, push, now) }
  }

  it('sends each device its reminder once, however often it runs', async () => {
    const { tick, pushed } = await run([], ['phone', 'laptop'])
    await tick()
    await tick()
    expect(pushed.sort()).toEqual(['https://push.test/laptop', 'https://push.test/phone'])
  })

  it('two runs at the same moment send one', async () => {
    const { tick, pushed } = await run([])
    await Promise.all([tick(), tick()])
    expect(pushed).toHaveLength(1)
  })

  it('tries again next time when the push service failed', async () => {
    const { tick, pushed } = await run(['failed'])
    expect(await tick()).toEqual({ sent: 0, failed: 1 })
    expect(await tick(new Date('2026-12-22T17:01:00Z'))).toEqual({ sent: 1, failed: 0 })
    expect(pushed).toHaveLength(2)
  })

  it('forgets a browser that is gone', async () => {
    const { tick, sent } = await run(['gone'])
    await tick()
    expect(sent.size).toBe(0)
  })
})

describe('a button on a notification', () => {
  const act = async (
    stored: Record<string, unknown> | null,
    action: 'done' | 'later',
    target = { id: 'bank' },
    now = NOW,
    repeat = series,
  ) => {
    const pushed: Change[] = []
    const store = {
      push: async (_: string, changes: Change[]) => (pushed.push(...changes), { accepted: changes.map((c) => c.id), rejected: [], rev: 1 }),
    } as unknown as StorePort
    const devices = {
      find: async () => ({ task: stored, series: repeat }),
      dayOf: async () => [],
    } as unknown as DevicePort
    const ok = await actOnTask({ store, devices }, 'me', { series_id: null, occurrence_on: null, ...target }, action, 'Asia/Calcutta', now)
    return { ok, change: pushed[0], rest: pushed.slice(1) }
  }
  const series = {
    id: '5d2f3f6e-1c57-4a53-9f43-0e6f6d1f1c11',
    rule: { freq: 'day', interval: 1 } as RepeatRule,
    text: 'Gym',
    highlight: null,
    notes: '',
    at_time: '22:30',
    steps: [{ id: 'warm', text: 'Warm up' }],
    deleted_at: null,
  }

  it('Done ticks it, and nothing else about it changes', async () => {
    const { change } = await act({ id: 'bank', done_at: null, deleted_at: null }, 'done')
    expect(change.fields).toEqual({ done_at: NOW.toISOString() })
    expect(Object.keys(change.clocks)).toEqual(['done_at'])
  })

  it('In an hour moves it an hour from now, into the next day when it has to', async () => {
    // 17:00 UTC is 22:30 in Kolkata.
    const stored = { id: 'bank', done_at: null, deleted_at: null }
    expect((await act(stored, 'later')).change.fields).toMatchObject({ at_time: '23:30', scheduled_on: '2026-12-22' })
    const late = new Date('2026-12-22T18:10:00Z')
    expect((await act(stored, 'later', undefined, late)).change.fields).toMatchObject({ at_time: '00:40', scheduled_on: '2026-12-23' })
  })

  it('a repeat nobody had opened is stored whole', async () => {
    const day = '2026-12-22'
    const target = { id: occurrenceId(series.id, day), series_id: series.id, occurrence_on: day }
    const { change, rest } = await act(null, 'done', target)
    expect(change).toMatchObject({
      id: target.id,
      fields: { text: 'Gym', scheduled_on: day, series_id: series.id, done_at: NOW.toISOString() },
    })
    expect(rest).toMatchObject([
      { table: 'steps', fields: { task_id: target.id, text: 'Warm up', done: false }, clocks: { text: expect.any(String) } },
    ])
    expect((await act(null, 'done', { ...target, id: 'made-up' })).ok).toBe(false)
  })

  it('a weekly goal is ticked on the day it was done, whichever turn it was', async () => {
    const first = '2026-12-21'
    const target = { id: occurrenceId(series.id, first), series_id: series.id, occurrence_on: first }
    const goal = { ...series, rule: { freq: 'week' as const, interval: 1, times: 2 } }
    const { change } = await act(null, 'done', target, NOW, goal)
    expect(change.fields).toMatchObject({ scheduled_on: '2026-12-22', occurrence_on: first })
  })

  it('leaves a task that is already done or deleted alone', async () => {
    expect(await act({ id: 'bank', done_at: 'x', deleted_at: null }, 'later')).toEqual({ ok: true, change: undefined, rest: [] })
    expect(await act({ id: 'bank', done_at: null, deleted_at: 'x' }, 'done')).toEqual({ ok: true, change: undefined, rest: [] })
  })
})
