'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import { db } from '@/data'
import { setSetting, settingId } from '@/data/commands/settings'
import { REMINDER_DEFAULTS, type ReminderKey } from '@/domain/reminders/settings'
import { pullFirst, syncEngine } from '@/features/account/hooks/useSync'
import { pushSupported, subscribe, unsubscribe, type PushDetails } from '@/lib/push'

const send = async (method: 'POST' | 'DELETE', body: unknown) => {
  const response = await fetch('/api/reminders/device', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`reminders ${response.status}`)
}
const save = (address: PushDetails, hello = false) => send('POST', { ...address, hello })

/** Stop reminders in this browser. The address is given up first, so they stop even when the server cannot be told. */
export const stopReminders = async () => {
  await db.setMeta('reminders', false)
  const endpoint = await unsubscribe().catch(() => null)
  if (endpoint) await send('DELETE', { endpoint }).catch(() => {})
}

/** The first browser to turn reminders on saves the starting times. Pulled first, so it never overwrites times picked elsewhere. */
const saveStartingTimes = async () => {
  await pullFirst()
  for (const key of Object.keys(REMINDER_DEFAULTS) as ReminderKey[])
    if (!(await db.settings.get(settingId(key)))) await setSetting(db, key, REMINDER_DEFAULTS[key])
  void syncEngine().sync()
}

/** `blocked`: notifications are off for Magpie in the browser's own settings, and only the person can change that. */
export type ReminderState = 'unsupported' | 'blocked' | 'off' | 'on'
export type ReminderProblem = 'blocked' | 'failed' | null

export const useReminders = () => {
  const saved = useLiveQuery(async () => (await db.getMeta('reminders')) ?? false, [])
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<ReminderProblem>(null)

  const turnOn = useCallback(async () => {
    setBusy(true)
    setProblem(null)
    try {
      // Must be the first thing after the tap, or the browser ignores it.
      const answer = await Notification.requestPermission()
      if (answer === 'denied') return setProblem('blocked')
      // Closed without an answer: nothing changed, and the button is still there.
      if (answer !== 'granted') return
      await saveStartingTimes()
      const address = await subscribe()
      if (!address) throw new Error('No address')
      await save(address, true)
      await db.setMeta('reminders', true)
    } catch {
      await stopReminders()
      setProblem('failed')
    } finally {
      setBusy(false)
    }
  }, [])

  const turnOff = useCallback(async () => {
    setBusy(true)
    setProblem(null)
    await stopReminders()
    setBusy(false)
  }, [])

  const state: ReminderState | undefined =
    saved === undefined
      ? undefined
      : !pushSupported()
        ? 'unsupported'
        : Notification.permission === 'denied'
          ? 'blocked'
          : saved && Notification.permission === 'granted'
            ? 'on'
            : 'off'
  return { state, busy, problem, turnOn, turnOff }
}

/**
 * Each time the app opens: the browser may have been given a new address, or
 * you may have travelled to another time zone. Tell the server either way.
 */
export const useKeepReminders = () => {
  const userId = useLiveQuery(() => db.getMeta('userId'), [])
  useEffect(() => {
    if (!userId || !pushSupported()) return
    void (async () => {
      if (!(await db.getMeta('reminders'))) return
      const address = await subscribe()
      if (address) await save(address)
    })().catch(() => {}) // Offline: the next open tries again.
  }, [userId])
}
