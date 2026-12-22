import { NextResponse } from 'next/server'
import { asUser } from '@/server/http'
import { actOnTask } from '@/server/reminders'
import { actSchema } from '../schema'

/** Done, or In an hour, pressed on a notification. The app may be closed, so the service worker calls this. */
export const POST = (request: Request) =>
  asUser(async ({ store, devices, userId }) => {
    const parsed = actSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: 'bad-request' }, { status: 400 })
    const { task, action, timezone } = parsed.data
    const ok = await actOnTask({ store, devices }, userId, task, action, timezone)
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ error: 'not-found' }, { status: 404 })
  })
