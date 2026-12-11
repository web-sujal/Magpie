'use client'

import Link from 'next/link'
import { parts, type Day } from '@/domain/dates/dates'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** One row: month and year, Today only when away, avatar for Settings. */
const PhoneHeader = ({ day, away, onToday, initial }: { day: Day; away: boolean; onToday: () => void; initial: string }) => {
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
      <Link
        href="/settings"
        aria-label="Settings"
        className={`${away ? '' : 'ml-auto'} grid size-11 place-items-center rounded-full bg-tertiary-container font-display text-[17px] font-extrabold text-on-tertiary-container`}
      >
        {initial}
      </Link>
    </header>
  )
}

export default PhoneHeader
