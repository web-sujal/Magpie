import { describe, expect, it } from 'vitest'
import { at, freshDb } from '@/test/db'
import { pullAll, pushAll } from '@/sync/engine'
import { fakeServer } from '@/sync/fake-server'
import { resetAll } from './reset'
import { getSetting, setSetting } from './settings'
import { addList, addTab, DEFAULT_LIST_ID, DEFAULT_TAB_ID, deleteTab, ensureSomeday } from './someday'
import { addTask } from './tasks'
import type { MagpieDB } from '../db'

const day = '2026-12-12'
const live = async (db: MagpieDB, table: 'tasks' | 'series' | 'lists' | 'tabs') =>
  (await db.store(table).toArray()).filter((r) => !r.deleted_at).map((r) => r.id)

const filled = async () => {
  const { db, undo } = freshDb()
  await ensureSomeday(db, { now: at() })
  await addTask(db, { day }, 'Dummy', { now: at() })
  await addTask(db, { day }, 'Water plants every day', { now: at() })
  const tab = await addTab(db, 'Test tab', { now: at() })
  await addTask(db, { listId: await addList(db, tab, 'Test list', { now: at() }) }, 'Dummy idea', { now: at() })
  await setSetting(db, 'name', 'Mira', { now: at() })
  return { db, undo }
}

describe('reset', () => {
  it('leaves only the starting Someday, and keeps settings', async () => {
    const { db } = await filled()
    await resetAll(db, { now: at(1) })
    expect(await live(db, 'tasks')).toEqual([])
    expect(await live(db, 'series')).toEqual([])
    expect(await live(db, 'tabs')).toEqual([DEFAULT_TAB_ID])
    expect(await live(db, 'lists')).toEqual([DEFAULT_LIST_ID])
    expect(await getSetting(db, 'name', '')).toBe('Mira')
  })

  it('can be undone', async () => {
    const { db, undo } = await filled()
    const before = [await live(db, 'tasks'), await live(db, 'series'), await live(db, 'lists'), await live(db, 'tabs')]
    await resetAll(db, { undo, now: at(1) })
    await undo.undo(db)
    expect([await live(db, 'tasks'), await live(db, 'series'), await live(db, 'lists'), await live(db, 'tabs')]).toEqual(before)
  })

  it('clears the other device too, and nothing comes back', async () => {
    const { db: a } = await filled()
    const { db: b } = freshDb()
    const server = fakeServer()
    await pushAll(a, server.transport)
    await pullAll(b, server.transport)
    await resetAll(a, { now: at(1) })
    for (const db of [a, b, a]) {
      await pushAll(db, server.transport)
      await pullAll(db, server.transport)
    }
    for (const db of [a, b]) {
      expect(await live(db, 'tasks')).toEqual([])
      expect(await live(db, 'tabs')).toEqual([DEFAULT_TAB_ID])
    }
  })

  it('the starting tab comes back after it was deleted', async () => {
    const { db } = freshDb()
    await ensureSomeday(db, { now: at() })
    await deleteTab(db, DEFAULT_TAB_ID, { now: at(1) })
    await ensureSomeday(db, { now: at(2) })
    expect(await live(db, 'tabs')).toEqual([DEFAULT_TAB_ID])
    expect(await live(db, 'lists')).toEqual([DEFAULT_LIST_ID])
  })

  it('sends lists after their tasks when clearing, and before them when undoing', async () => {
    const { db, undo } = await filled()
    const server = fakeServer()
    const sent: string[][] = []
    const transport = {
      ...server.transport,
      push: async (changes: Parameters<typeof server.transport.push>[0]) => {
        sent.push(changes.map((c) => c.table))
        return server.transport.push(changes)
      },
    }
    await pushAll(db, transport)
    await resetAll(db, { undo })
    await pushAll(db, transport)
    await undo.undo(db)
    await pushAll(db, transport)
    const [, cleared, undone] = sent
    expect(cleared.lastIndexOf('lists')).toBeGreaterThan(cleared.lastIndexOf('tasks'))
    expect(undone.lastIndexOf('lists')).toBeLessThan(undone.indexOf('tasks'))
  })
})
