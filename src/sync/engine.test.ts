import { describe, expect, it, vi } from 'vitest'
import { addTask, setDone, updateTask } from '@/data/commands/tasks'
import { at, freshDb } from '@/test/db'
import { applyPulled, createSyncEngine, pullAll, pushAll, pushOnce } from './engine'
import { fakeServer } from './fake-server'
import { SignedOutError } from './types'

const day = '2026-12-12'

describe('sync engine', () => {
  it('outbox entries leave only when the server confirms them', async () => {
    const { db } = freshDb()
    const server = fakeServer()
    await addTask(db, { day }, 'Pay rent', { now: at() })
    const failing = { ...server.transport, push: async () => Promise.reject(new Error('network')) }
    await expect(pushOnce(db, failing)).rejects.toThrow()
    expect(await db.outbox.count()).toBe(1)
    await pushOnce(db, server.transport)
    expect(await db.outbox.count()).toBe(0)
  })

  it('an edit made while a push is in flight stays in the outbox', async () => {
    const { db } = freshDb()
    const server = fakeServer()
    const id = (await addTask(db, { day }, 'Pay rent', { now: at() }))!
    const slow = {
      ...server.transport,
      push: async (changes: Parameters<typeof server.transport.push>[0]) => {
        await updateTask(db, id, { text: 'Pay rent today' }, { now: at(1) })
        return server.transport.push(changes)
      },
    }
    await pushOnce(db, slow)
    const left = await db.outbox.toArray()
    expect(left).toHaveLength(1)
    expect(left[0].fields.text).toBe('Pay rent today')
  })

  it('pushing the same changes twice gives the same server state', async () => {
    const { db } = freshDb()
    const server = fakeServer()
    await addTask(db, { day }, 'Pay rent', { now: at() })
    const changes = (await db.outbox.toArray()).map(({ table, id, fields, clocks }) => ({ table, id, fields, clocks }))
    await server.transport.push(changes)
    const first = JSON.stringify([...server.rows.values()].map((r) => ({ ...r.row, rev: 0 })))
    await server.transport.push(changes)
    expect(JSON.stringify([...server.rows.values()].map((r) => ({ ...r.row, rev: 0 })))).toBe(first)
  })

  it('pulls page by page; the cursor only moves after a page is saved', async () => {
    const a = freshDb().db
    const b = freshDb().db
    const server = fakeServer()
    await addTask(a, { day }, 'template', { now: at() })
    const [t] = await a.outbox.toArray()
    await server.transport.push(
      Array.from({ length: 1200 }, (_, i) => ({
        table: 'tasks',
        id: crypto.randomUUID(),
        fields: { ...t.fields, text: `task ${i}` },
        clocks: t.clocks,
      })),
    )

    server.failPullAfter(1)
    await expect(pullAll(b, server.transport)).rejects.toThrow('network')
    expect(await b.getMeta('cursor')).toBe(500)
    expect(await b.tasks.count()).toBe(500)

    server.failPullAfter(Infinity)
    await pullAll(b, server.transport)
    expect(await b.tasks.count()).toBe(1200)
  })

  it('offline text edit on one device and a tick on the other keep both', async () => {
    const a = freshDb().db
    const b = freshDb().db
    const server = fakeServer()
    const id = (await addTask(a, { day }, 'Call Mira', { now: at() }))!
    await pushAll(a, server.transport)
    await pullAll(b, server.transport)

    await updateTask(a, id, { text: 'Call Mira about Sunday' }, { now: at(5) })
    await setDone(b, id, true, { now: at(6) })
    for (const db of [a, b, a]) {
      await pushAll(db, server.transport)
      await pullAll(db, server.transport)
    }
    for (const db of [a, b]) {
      const task = await db.tasks.get(id)
      expect(task?.text).toBe('Call Mira about Sunday')
      expect(task?.done_at).not.toBeNull()
    }
  })

  it('a pulled older value does not overwrite a local edit that is still waiting', async () => {
    const { db } = freshDb()
    const id = (await addTask(db, { day }, 'Local', { now: at(10) }))!
    const local = (await db.tasks.get(id))!
    await applyPulled(
      db,
      [
        {
          table: 'tasks',
          row: {
            ...local,
            text: 'Older',
            clocks: { ...local.clocks, text: '2026-12-12T08:00:00.000Z_0000_zzzzzz' },
            user_id: 'u1',
            rev: 1,
          },
        },
      ],
      1,
    )
    expect((await db.tasks.get(id))?.text).toBe('Local')
    expect((await db.tasks.get(id)) as Record<string, unknown>).not.toHaveProperty('user_id')
  })

  it('a new device makes its starting tab only after the first pull, and shares its id', async () => {
    const a = freshDb().db
    const b = freshDb().db
    const server = fakeServer()
    await createSyncEngine(a, server.transport).sync()
    await createSyncEngine(b, server.transport).sync()
    await createSyncEngine(a, server.transport).sync()
    expect((await a.tabs.toArray()).filter((t) => !t.deleted_at)).toHaveLength(1)
    expect((await b.tabs.toArray()).filter((t) => !t.deleted_at)).toHaveLength(1)
  })

  it('stays signed out while background runs are refused, so the sign-in form is not reset', async () => {
    const { db } = freshDb()
    const states: string[] = []
    const refused = { ...fakeServer().transport, pull: async () => Promise.reject(new SignedOutError()) }
    const engine = createSyncEngine(db, refused, (s) => states.push(s.state))
    await engine.sync()
    await engine.sync()
    expect(states).toEqual(['syncing', 'signed-out', 'signed-out'])
  })

  it('a refusal from before the sign-in does not sign the new session out', async () => {
    const { db } = freshDb()
    const server = fakeServer()
    let refuse = () => {}
    const states: string[] = []
    let first = true
    const transport = {
      ...server.transport,
      pull: (since: number, limit: number) => {
        if (!first) return server.transport.pull(since, limit)
        first = false
        return new Promise<never>((_, reject) => (refuse = () => reject(new SignedOutError())))
      },
    }
    const engine = createSyncEngine(db, transport, (s) => states.push(s.state))
    const old = engine.sync()
    await vi.waitFor(() => expect(first).toBe(false))
    void engine.signedIn()
    refuse()
    await old
    await vi.waitFor(() => expect(engine.status().state).toBe('idle'))
    expect(states).not.toContain('signed-out')
  })
})
