'use client'

import { useRouter } from 'next/navigation'
import { useMemo } from 'react'
import { db, undo } from '@/data'
import { decide } from '@/data/commands/check-in'
import { laterList } from '@/data/commands/someday'
import type { TaskRef } from '@/data/commands/tasks'
import { WEEKDAY_NAMES, weekdayOf, type Day } from '@/domain/dates/dates'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'
import { useToast } from '@/features/shell/toast'
import { feedback } from '@/lib/feedback'

export type Destination = Day | 'someday' | 'drop'

/** What Check-in can do about a task, each with a way back. */
export const useDecide = () => {
  const today = useToday()
  const phone = usePhone()
  const router = useRouter()

  return useMemo(() => {
    const say = (to: Destination, count: number) => {
      const them = count === 1 ? '' : `${count} tasks `
      if (to === 'drop') return count === 1 ? 'Dropped. That’s allowed.' : `${count} tasks dropped.`
      if (to === 'someday') return `${them || 'It’s '}in Someday, under Later.`
      const day = to === today ? 'today' : WEEKDAY_NAMES[weekdayOf(to)]
      return count === 1 ? `It’s on ${day}.` : `${them}moved to ${day}.`
    }
    return {
      send: async (refs: readonly TaskRef[], to: Destination) => {
        feedback(to === 'drop' ? 'delete' : 'drop')
        const place = to === 'drop' ? to : to === 'someday' ? { listId: await laterList(db) } : { day: to }
        await decide(db, refs, place, { undo })
        await db.setMeta('decidedOn', today)
        useToast.getState().show({ message: say(to, refs.length), action: { label: 'Undo', run: () => void undo.undo(db) } })
      },
      celebrated: (news: string) => db.setMeta('celebrated', news),
      /** Open Days at that day; `add` also gets it ready to type. */
      openDay: (day: Day, add = false) => {
        useUI.getState().set({
          start: day === today ? null : day,
          ...(add && (phone ? { adding: { day }, below: null } : { prefill: { target: `add-${day}`, text: '' } })),
        })
        router.push('/')
      },
    }
  }, [today, phone, router])
}
