import { describe, expect, it } from 'vitest'
import { stuckTasks } from '@/domain/check-in/check-in'
import { at, freshDb } from '@/test/db'
import { pullAll, pushAll } from '@/sync/engine'
import { fakeServer } from '@/sync/fake-server'
import { decide } from './check-in'
import { resetAll } from './reset'
import { rollover } from './rollover'
import { laterList } from './someday'
import { addTask, sendToDay } from './tasks'

const DAY = 24 * 60
const sat = '2026-12-12'
const sun = '2026-12-13'

/** A task left behind on three days in a row, now on Tuesday 15 December. */
const stuck = async () => {
  const { db, undo } = freshDb()
  const id = (await addTask(db, { day: sat }, 'Call the bank', { now: at() }))!
  await rollover(db, sun, { now: at(DAY) })
  await rollover(db, '2026-12-14', { now: at(2 * DAY) })
  await rollover(db, '2026-12-15', { now: at(3 * DAY) })
  const now = at(3 * DAY + 5)
  return { db, undo, id, now, row: () => db.tasks.get(id).then((t) => t!), found: async () => stuckTasks(await db.tasks.toArray()).length }
}

describe('missed days', () => {
  it('rolling over remembers each day', async () => {
    const { row, found } = await stuck()
    expect((await row()).missed_on).toEqual([sat, sun, '2026-12-14'])
    expect(await found()).toBe(1)
  })

  it('undoing a move takes the missed day back, and does not add one', async () => {
    const { db, undo, id, now, row } = await stuck()
    await sendToDay(db, id, '2026-12-18', { now, undo })
    expect((await row()).missed_on).toHaveLength(4)
    await undo.undo(db)
    expect(await row()).toMatchObject({ scheduled_on: '2026-12-15', missed_on: [sat, sun, '2026-12-14'] })
  })

  it('reach the other device', async () => {
    const { db, id } = await stuck()
    const { transport } = fakeServer()
    const other = freshDb().db
    await pushAll(db, transport)
    await pullAll(other, transport)
    expect((await other.tasks.get(id))!.missed_on).toHaveLength(3)
  })

  it('go when everything is reset', async () => {
    const { db, row } = await stuck()
    await resetAll(db, { now: at(4 * DAY) })
    expect((await row()).missed_on).toBeNull()
  })
})

describe('decide', () => {
  it('settles a task wherever it goes, even where it already is, and it comes back once missed again', async () => {
    const { db, undo, id, now, row, found } = await stuck()
    await decide(db, [id], { day: '2026-12-15' }, { now, undo })
    expect(await found()).toBe(0)
    await undo.undo(db)
    expect(await found()).toBe(1)
    await decide(db, [id], { day: '2026-12-17' }, { now, undo })
    expect(await row()).toMatchObject({ scheduled_on: '2026-12-17', rolled_from: null })
    expect(await found()).toBe(0)
    await rollover(db, '2026-12-18', { now: at(6 * DAY) })
    expect(await found()).toBe(1)
  })

  it('moves several in order as one step, parks them in Later, and drops them', async () => {
    const { db, undo, id, now } = await stuck()
    const other = (await addTask(db, { day: '2026-12-15' }, 'Groceries', { now }))!
    await decide(db, [id, other], { day: '2026-12-19' }, { now, undo })
    const moved = (await db.tasks.where('scheduled_on').equals('2026-12-19').toArray()).sort((a, b) => (a.position < b.position ? -1 : 1))
    expect(moved.map((t) => t.id)).toEqual([id, other])
    await undo.undo(db)
    expect(await db.tasks.where('scheduled_on').equals('2026-12-15').count()).toBe(2)

    const listId = await laterList(db)
    await decide(db, [other], { listId }, { now, undo })
    expect(await db.tasks.get(other)).toMatchObject({ list_id: listId, scheduled_on: null })
    await decide(db, [id], 'drop', { now, undo })
    expect((await db.tasks.get(id))!.deleted_at).not.toBeNull()
  })
})
