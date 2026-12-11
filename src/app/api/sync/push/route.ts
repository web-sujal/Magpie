import { NextResponse } from 'next/server'
import { asUser } from '@/server/http'
import { pushSchema } from '../schema'

/** Send waiting changes. Safe to repeat: the same change twice gives one result. */
export const POST = (request: Request) =>
  asUser(async ({ store, userId }) => {
    const parsed = pushSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: 'bad-request' }, { status: 400 })
    return NextResponse.json(await store.push(userId, parsed.data.changes))
  })
