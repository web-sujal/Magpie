'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { dayOf, isDay } from '@/domain/dates/dates'
import { syncEngine } from '@/features/account/hooks/useSync'
import { useUI } from '@/features/shell/store'

const goTo = (day: unknown) => {
  if (isDay(day)) useUI.getState().set({ start: day === dayOf(new Date()) ? null : day, selection: null, details: null })
}

/** A notification was tapped: show its day. One of its buttons was pressed: fetch the change it made. */
export const useNotified = () => {
  const router = useRouter()
  useEffect(() => {
    const url = new URL(location.href)
    const day = url.searchParams.get('day')
    if (day) {
      goTo(day)
      url.searchParams.delete('day')
      history.replaceState(history.state, '', url)
    }
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'changed') void syncEngine().sync()
      if (event.data?.type === 'open') {
        goTo(event.data.day)
        router.push('/')
      }
    }
    navigator.serviceWorker?.addEventListener('message', onMessage)
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage)
  }, [router])
}
