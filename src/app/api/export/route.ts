import { NextResponse } from 'next/server'
import { asUser } from '@/server/http'

/** Everything on the server, deleted rows included, as one JSON file. */
export const GET = () =>
  asUser(async ({ store, userId }) => {
    const file = await store.exportAll(userId)
    const day = new Date().toISOString().slice(0, 10)
    return NextResponse.json(file, {
      headers: { 'Content-Disposition': `attachment; filename="magpie-${day}.json"`, 'Cache-Control': 'no-store' },
    })
  })
