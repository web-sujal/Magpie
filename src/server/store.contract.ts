import { describe, expect, it } from 'vitest'
import type { Change } from '@/domain/sync/merge'
import type { StorePort } from './ports'

export type Tenant = { store: StorePort; userId: string }

// Clocks an hour in the past: the server caps clocks from the future at its own time.
const base = Date.now() - 3_600_000
const clock = (minute: number, device = 'aaaaaa') => `${new Date(base + minute * 60_000).toISOString()}_0000_${device}`

const task = (id: string, fields: Record<string, unknown>, minute: number): Change => ({
  table: 'tasks',
  id,
  fields,
  clocks: Object.fromEntries(Object.keys(fields).map((k) => [k, clock(minute)])),
})

const newTask = (id: string, text: string, minute = 0) =>
  task(
    id,
    { kind: 'task', text, scheduled_on: '2026-12-12', list_id: null, position: 'a0', notes: '', done_at: null, deleted_at: null },
    minute,
  )

/**
 * Every StorePort adapter must pass this. `tenants` gives two separate signed-in users.
 * Run by `server/<adapter>/store.test.ts`.
 */
export const storeContract = (name: string, tenants: () => Promise<[Tenant, Tenant]>) =>
  describe(`StorePort contract: ${name}`, () => {
    it('push then pull returns the row', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      const pushed = await a.store.push(a.userId, [newTask(id, 'Pay rent')])
      expect(pushed.accepted).toEqual([id])
      const pulled = await a.store.pull(a.userId, 0, 100)
      const row = pulled.rows.find((r) => r.row.id === id)
      expect(row?.table).toBe('tasks')
      expect(row?.row.text).toBe('Pay rent')
      expect(pulled.rev).toBe(pushed.rev)
    })

    it('a repeat keeps the steps and links it gives to each day, and can go back to none', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      const steps = [{ id: crypto.randomUUID(), text: 'Warm up' }]
      const links = [{ id: crypto.randomUUID(), url: 'https://example.com/', label: 'Plan' }]
      const series = (fields: Record<string, unknown>, minute: number): Change => ({ ...task(id, fields, minute), table: 'series' })
      const row = async () => (await a.store.pull(a.userId, 0, 1000)).rows.find((r) => r.row.id === id)?.row
      await a.store.push(a.userId, [series({ rule: { freq: 'day', interval: 1 }, starts_on: '2026-12-12', text: 'Gym', steps, links }, 0)])
      expect(await row()).toMatchObject({ steps, links })
      await a.store.push(a.userId, [series({ steps: null }, 1)])
      expect(await row()).toMatchObject({ steps: null, links })
    })

    it('pushing the same change twice changes nothing the second time', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      await a.store.push(a.userId, [newTask(id, 'Once')])
      const { rev } = await a.store.pull(a.userId, 0, 1000)
      await a.store.push(a.userId, [newTask(id, 'Once')])
      const again = await a.store.pull(a.userId, rev, 1000)
      expect(again.rows).toHaveLength(0)
    })

    it('per field, the newer clock wins and an older one is ignored', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      await a.store.push(a.userId, [newTask(id, 'Call Mira', 0)])
      await a.store.push(a.userId, [task(id, { text: 'Call Mira about Sunday' }, 5)])
      await a.store.push(a.userId, [task(id, { done_at: '2026-12-12T09:06:00.000Z' }, 6)])
      await a.store.push(a.userId, [task(id, { text: 'stale' }, 1)])
      const row = (await a.store.pull(a.userId, 0, 1000)).rows.find((r) => r.row.id === id)!.row
      expect(row.text).toBe('Call Mira about Sunday')
      expect(row.done_at).not.toBeNull()
    })

    it('a device clock hours ahead does not win forever', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      await a.store.push(a.userId, [newTask(id, 'Start', 0)])
      const ahead = `${new Date(Date.now() + 3 * 3_600_000).toISOString()}_0000_ffffff`
      await a.store.push(a.userId, [{ table: 'tasks', id, fields: { text: 'from the future' }, clocks: { text: ahead } }])
      await new Promise((r) => setTimeout(r, 10))
      const later = `${new Date(Date.now() + 6 * 60_000).toISOString()}_0000_aaaaaa`
      await a.store.push(a.userId, [{ table: 'tasks', id, fields: { text: 'a normal edit, a bit later' }, clocks: { text: later } }])
      const row = (await a.store.pull(a.userId, 0, 1000)).rows.find((r) => r.row.id === id)!.row
      expect(row.text).toBe('a normal edit, a bit later')
    })

    it('a delete is not undone by an older edit', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      await a.store.push(a.userId, [newTask(id, 'Gone', 0), task(id, { deleted_at: '2026-12-12T09:10:00.000Z' }, 10)])
      await a.store.push(a.userId, [task(id, { text: 'edited earlier offline' }, 3)])
      const row = (await a.store.pull(a.userId, 0, 1000)).rows.find((r) => r.row.id === id)!.row
      expect(row.deleted_at).not.toBeNull()
    })

    it('pull pages with `more` until done', async () => {
      const [a] = await tenants()
      const { rev: start } = await a.store.pull(a.userId, 0, 1000)
      await a.store.push(
        a.userId,
        Array.from({ length: 7 }, (_, i) => newTask(crypto.randomUUID(), `t${i}`)),
      )
      const seen: string[] = []
      let cursor = start
      for (;;) {
        const page = await a.store.pull(a.userId, cursor, 3)
        seen.push(...page.rows.map((r) => r.row.id))
        cursor = page.rev
        if (!page.more) break
      }
      expect(new Set(seen).size).toBe(7)
    })

    it('users never see or change each other’s rows', async () => {
      const [a, b] = await tenants()
      const id = crypto.randomUUID()
      await a.store.push(a.userId, [newTask(id, 'A only')])
      expect((await b.store.pull(b.userId, 0, 1000)).rows.some((r) => r.row.id === id)).toBe(false)
      await b.store.push(b.userId, [task(id, { text: 'B was here' }, 30)])
      const mine = (await a.store.pull(a.userId, 0, 1000)).rows.find((r) => r.row.id === id)!.row
      expect(mine.text).toBe('A only')
    })

    it('export has every table, deleted rows included', async () => {
      const [a] = await tenants()
      const id = crypto.randomUUID()
      await a.store.push(a.userId, [newTask(id, 'Exported', 0), task(id, { deleted_at: '2026-12-12T09:10:00.000Z' }, 10)])
      const file = await a.store.exportAll(a.userId)
      expect(file.version).toBe(1)
      expect((file.tasks as { id: string }[]).some((t) => t.id === id)).toBe(true)
    })
  })
