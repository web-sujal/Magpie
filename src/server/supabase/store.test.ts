// @vitest-environment node
import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import type { DevicePort } from '../ports'
import { storeContract, type Tenant } from '../store.contract'
import { supabaseDevices, supabaseReminders } from './reminders'
import { supabaseStore } from './store'

const url = process.env.SUPABASE_TEST_URL
const anon = process.env.SUPABASE_TEST_ANON_KEY
const service = process.env.SUPABASE_TEST_SERVICE_KEY
const secret = process.env.SUPABASE_TEST_REMINDER_SECRET

/** A fresh confirmed user on the local stack, signed in. */
const tenant = async (): Promise<Tenant & { devices: DevicePort }> => {
  const admin = createClient(url!, service!, { auth: { persistSession: false } })
  const email = `contract-${crypto.randomUUID()}@example.test`
  const password = crypto.randomUUID()
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw error
  const client = createClient(url!, anon!, { auth: { persistSession: false } })
  const { data, error: signInError } = await client.auth.signInWithPassword({ email, password })
  if (signInError) throw signInError
  return { store: supabaseStore(client), devices: supabaseDevices(client), userId: data.user.id }
}

if (url && anon && service) storeContract('Supabase (local)', async () => [await tenant(), await tenant()])
else describe.skip('StorePort contract: Supabase (local)', () => it('needs `pnpm test:contract` with the local stack running'))

describe.runIf(url && anon && secret)('reminders: Supabase (local)', () => {
  it('a timed task goes from a push to the waiting line, is claimed once, and is then done with', async () => {
    const [a, b] = await Promise.all([tenant(), tenant()])
    const line = supabaseReminders(createClient(url!, anon!, { auth: { persistSession: false } }), secret!)
    const endpoint = `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`
    const address = { endpoint, p256dh: 'k', auth: 'a' }
    expect(await a.devices.save(a.userId, address, 'Asia/Calcutta')).toBe(true)

    const id = crypto.randomUUID()
    const local = new Date(Date.now() + 5.5 * 3_600_000).toISOString()
    const [day, time] = [local.slice(0, 10), local.slice(11, 16)]
    const clock = `${new Date(Date.now() - 60_000).toISOString()}_0000_aaaaaa`
    const change = (table: string, rowId: string, fields: Record<string, unknown>) => ({
      table,
      id: rowId,
      fields,
      clocks: Object.fromEntries(Object.keys(fields).map((k) => [k, clock])),
    })
    const { rejected } = await a.store.push(a.userId, [
      change('settings', crypto.randomUUID(), { key: 'remindTasks', value: true }),
      change('tasks', id, { text: 'Call the bank', scheduled_on: day, position: 'a0', at_time: time }),
    ])
    expect(rejected).toEqual([])

    const mine = async () => (await line.due()).find((d) => d.device.endpoint === endpoint)
    const due = await mine()
    expect(due).toMatchObject({ timezone: 'Asia/Calcutta', tasks: [{ id, at_time: time, scheduled_on: day }], sent: [] })
    expect((await a.devices.find(a.userId, id, null)).task?.text).toBe('Call the bank')
    expect((await b.devices.find(b.userId, id, null)).task).toBeNull()

    const keys = [`task:${id}:${day}T${time}`]
    expect(await line.claim(due!.device.id, keys)).toEqual(keys)
    expect(await line.claim(due!.device.id, keys)).toEqual([])
    await line.finish(due!.device.id, keys, true)
    expect(await mine()).toBeUndefined()
    await line.forget(due!.device.id)
  })

  it('needs the right secret', async () => {
    const line = supabaseReminders(createClient(url!, anon!, { auth: { persistSession: false } }), 'guess')
    await expect(line.due()).rejects.toMatchObject({ code: '42501' })
  })
})
