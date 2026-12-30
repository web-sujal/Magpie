'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { db } from '@/data'
import { getSetting, setSetting } from '@/data/commands/settings'
import { pullFirst } from '@/features/account/hooks/useSync'
import { useSetting } from '@/features/settings/hooks/useSetting'
import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { LATEST } from '../news'

/** Is there something on the page not looked at yet? */
export const useUnseenNews = () => {
  const [seen] = useSetting<string | null>('newsSeen', LATEST)
  return seen !== LATEST
}

/** After an update, one short message, once for all devices. Someone who just started has nothing to catch up on. */
export const useNews = () => {
  const router = useRouter()
  useEffect(() => {
    let gone = false
    // Asked right away: the first task can be there within a second.
    const started = Promise.all([db.tasks.count(), db.getMeta('userId')]).then(([tasks, user]) => tasks === 0 && !user)
    const tell = async () => {
      const fresh = await started
      // Another device may have told already.
      await pullFirst().catch(() => undefined)
      if (gone || (await getSetting<string | null>(db, 'newsTold', null)) === LATEST) return
      // Never over another message or something that is open: then the next time Magpie opens.
      const ui = useUI.getState()
      const busy = useToast.getState().toast || ui.selection || document.querySelector('[role=dialog], [role=menu]')
      if (gone || (busy && !fresh)) return
      await setSetting(db, 'newsTold', LATEST)
      await setSetting(db, 'newsSeen', fresh ? LATEST : 'before')
      if (fresh || location.pathname === '/whats-new') return
      useToast.getState().show({
        message: 'Magpie learned something new',
        action: { label: 'Show me', run: () => router.push('/whats-new') },
      })
    }
    const timer = setTimeout(() => void tell(), 1500)
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [router])
}
