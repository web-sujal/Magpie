import 'server-only'
import { NextResponse } from 'next/server'
import { server } from '.'

/** Runs a handler for the signed-in user; 401 when signed out, 500 without details when the store fails. */
export const asUser = async (handler: (ctx: Awaited<ReturnType<typeof server>> & { userId: string }) => Promise<Response>) => {
  const s = await server()
  const user = await s.auth.currentUser()
  if (!user) return NextResponse.json({ error: 'signed-out' }, { status: 401 })
  try {
    return await handler({ ...s, userId: user.id })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
