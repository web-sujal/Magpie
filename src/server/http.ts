import 'server-only'
import { NextResponse } from 'next/server'
import { server } from '.'

/** Runs a handler for the signed-in user; 401 only when signed out, 500 without details when anything fails. */
export const asUser = async (handler: (ctx: Awaited<ReturnType<typeof server>> & { userId: string }) => Promise<Response>) => {
  const s = await server()
  try {
    const user = await s.auth.currentUser()
    if (!user) return NextResponse.json({ error: 'signed-out' }, { status: 401 })
    return await handler({ ...s, userId: user.id })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
