'use client'

import { useEffect, useState } from 'react'
import { dayOf, type Day } from '@/domain/dates/dates'

/** Today as a Day; updates at midnight and when the app comes back into view. */
export const useToday = (): Day => {
  const [today, setToday] = useState(() => dayOf(new Date()))

  useEffect(() => {
    const check = () => setToday(dayOf(new Date()))
    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1).getTime() - now.getTime()
    const timer = setTimeout(check, midnight)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [today])

  return today
}
