'use client'

import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { sendCode, signOut, verifyCode } from '@/app/actions/account'
import { db } from '@/data'
import { ALL_STORES } from '@/data/db'
import { pushAll } from '@/sync/engine'
import { fetchTransport } from '@/sync/transport'
import { stopReminders } from '@/features/reminders/hooks/useReminders'
import { syncEngine } from './useSync'

export type Account = { userId: string; email: string } | null

/** Who is signed in on this device (kept on the device, so it shows offline too). */
export const useAccount = (): Account | undefined =>
  useLiveQuery(async () => {
    const [userId, email] = await Promise.all([db.getMeta('userId'), db.getMeta('email')])
    return userId ? { userId, email: email ?? '' } : null
  }, [])

export const useAccountActions = () =>
  useMemo(
    () => ({
      sendCode,
      verify: async (email: string, code: string) => {
        const result = await verifyCode(email, code)
        if (!result.ok) return result
        await db.setMeta('userId', result.value.id)
        await db.setMeta('email', result.value.email)
        // Ask the browser not to clear the device copy under storage pressure.
        void navigator.storage?.persist?.()
        void syncEngine().signedIn()
        return result
      },
      /** Pushes first, then wipes this device's copy. Everything stays on the server. */
      signOut: async () => {
        try {
          await pushAll(db, fetchTransport)
        } catch {
          return { ok: false as const, error: 'unsent' as const }
        }
        // While still signed in, so the server can forget this browser.
        await stopReminders()
        await signOut()
        const device = await db.getMeta('device')
        await db.transaction('rw', ALL_STORES as unknown as string[], async () => {
          for (const name of ALL_STORES) await db.table(name).clear()
          if (device) await db.setMeta('device', device)
        })
        // A full reload on purpose: drops the in-memory undo stack, sync engine and UI state too.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        location.assign('/')
        return { ok: true as const }
      },
    }),
    [],
  )
