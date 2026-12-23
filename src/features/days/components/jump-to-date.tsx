'use client'

import { usePathname, useRouter } from 'next/navigation'
import Calendar from '@/components/shared/calendar'
import Dialog from '@/components/shared/dialog'
import type { Day } from '@/domain/dates/dates'
import BottomSheet from '@/features/phone/components/bottom-sheet'
import { usePhone } from '@/features/shell/hooks/useMedia'
import { useToday } from '@/features/shell/hooks/useToday'
import { useUI } from '@/features/shell/store'

/** Go straight to any day. Opened from the month's name, G then C, or the command menu. */
const JumpToDate = () => {
  const open = useUI((s) => s.calendarOpen)
  return open ? <Picker /> : null
}

const Picker = () => {
  const today = useToday()
  const start = useUI((s) => s.start)
  const set = useUI((s) => s.set)
  const path = usePathname()
  const router = useRouter()
  const phone = usePhone()
  const close = () => set({ calendarOpen: false })
  const pick = (day: Day) => {
    set({ calendarOpen: false, start: day === today ? null : day, selection: null })
    if (path !== '/') router.push('/')
  }
  const calendar = (onPick: (day: Day) => void) => <Calendar value={start ?? today} today={today} onPick={onPick} />

  if (phone)
    return (
      <BottomSheet label="Jump to a date" onClose={close} className="px-4">
        {(dismiss) => calendar((day) => dismiss(() => pick(day)))}
      </BottomSheet>
    )
  return (
    <Dialog open onClose={close} label="Jump to a date" className="max-w-sm p-5">
      {calendar(pick)}
    </Dialog>
  )
}

export default JumpToDate
