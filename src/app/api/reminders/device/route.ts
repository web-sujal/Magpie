import { NextResponse } from 'next/server'
import { asUser } from '@/server/http'
import { deviceSchema, removeSchema } from '../schema'

const bad = () => NextResponse.json({ error: 'bad-request' }, { status: 400 })

/** Save this browser's address. `hello` sends a first notification the whole way round, so you see that it works. */
export const POST = (request: Request) =>
  asUser(async ({ devices, push, userId }) => {
    const parsed = deviceSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return bad()
    const { timezone, hello, ...address } = parsed.data
    await devices.save(userId, address, timezone)
    const greeting = { title: 'You’re all set', body: 'This is how I’ll nudge you. Gently, promise.', tag: 'hello' }
    const outcome = hello ? await push(address, greeting, { tag: 'hello', ttlMinutes: 10 }) : 'sent'
    if (outcome === 'gone') await devices.remove(userId, address.endpoint)
    return outcome === 'sent' ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'push' }, { status: 502 })
  })

export const DELETE = (request: Request) =>
  asUser(async ({ devices, userId }) => {
    const parsed = removeSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return bad()
    await devices.remove(userId, parsed.data.endpoint)
    return NextResponse.json({ ok: true })
  })
