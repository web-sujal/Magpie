import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { reminderServer } from '@/server'
import { runReminders } from '@/server/reminders'

export const maxDuration = 30

const digest = (text: string) => createHash('sha256').update(text).digest()

/** Called by the timer in the database when something may be due. Nobody is signed in here: the secret is the pass. */
export const POST = async (request: Request) => {
  const secret = process.env.REMINDER_SECRET
  const given = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  if (!secret || !timingSafeEqual(digest(given), digest(secret))) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  try {
    const { reminders, push } = reminderServer(secret)
    return NextResponse.json(await runReminders(reminders, push))
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
