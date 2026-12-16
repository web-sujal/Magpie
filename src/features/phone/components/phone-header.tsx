'use client'

import Link from 'next/link'
import { parts, type Day } from '@/domain/dates/dates'
import Avatar from '@/features/account/components/avatar'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** One row: month and year, Today only when away, avatar for Settings. */
const PhoneHeader = ({ day, away, onToday }: { day: Day; away: boolean; onToday: () => void }) => {
  const { year, month } = parts(day)
  return (
    <header className="flex items-center gap-2 px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-2">
      <h1 className="font-display text-[28px] leading-none font-extrabold tracking-tight">
        {MONTHS[month - 1]} <span className="text-primary">{year}</span>
      </h1>
      {away && (
        <button
          type="button"
          onClick={onToday}
          className="ml-auto h-10 rounded-full bg-secondary-container px-4 text-[14px] font-bold text-on-secondary-container"
        >
          Today
        </button>
      )}
      <Link href="/settings" aria-label="Settings" className={away ? '' : 'ml-auto'}>
        <Avatar className="size-11 rounded-full text-[17px]" />
      </Link>
    </header>
  )
}

export default PhoneHeader
