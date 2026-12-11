import { NextResponse } from 'next/server'
import { asUser } from '@/server/http'
import { pullSchema } from '../schema'

/** Rows changed after `since`, oldest first, one page at a time. */
export const GET = (request: Request) =>
  asUser(async ({ store, userId }) => {
    const parsed = pullSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    if (!parsed.success) return NextResponse.json({ error: 'bad-request' }, { status: 400 })
    return NextResponse.json(await store.pull(userId, parsed.data.since, parsed.data.limit), { headers: { 'Cache-Control': 'no-store' } })
  })
