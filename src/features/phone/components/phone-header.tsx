'use client'

import Link from 'next/link'
import { ChevronDown } from '@/components/icons'
import { parts, type Day } from '@/domain/dates/dates'
import Avatar from '@/features/account/components/avatar'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** One row: month and year, Today only when away, avatar for Settings. */
const PhoneHeader = ({ day, away, onToday }: { day: Day; away: boolean; onToday: () => void }) => {
  const { year, month } = parts(day)
  const set = useUI((s) => s.set)
  return (
    <header className="flex items-center gap-2 px-4.5 pt-[max(12px,env(safe-area-inset-top))] pb-2">
      <h1 className="font-display text-[28px] leading-none font-extrabold tracking-tight">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => set({ calendarOpen: true })}
          className="-my-2 -ml-2 flex min-h-12 items-center rounded-2xl px-2 active:bg-surface-high"
        >
          {/* Beside "Today", the long months give up some letters instead of pushing it off the screen. */}
          {away ? MONTHS[month - 1].slice(0, 3) : MONTHS[month - 1]}
          <span className="ml-2 text-primary">{year}</span>
          <ChevronDown className="ml-0.5 size-5 text-text-muted" />
        </button>
      </h1>
      {away && (
        <button
          type="button"
          onClick={onToday}
          className="ml-auto h-12 rounded-[24px] bg-secondary-container px-4.5 text-[14px] font-bold text-on-secondary-container transition-morph active:rounded-[14px]"
        >
          Today
        </button>
      )}
      <Link href="/settings" aria-label="Settings" className={cn('grid size-12 place-items-center rounded-full', !away && 'ml-auto')}>
        <Avatar className="size-11 rounded-full text-[17px]" />
      </Link>
    </header>
  )
}

export default PhoneHeader
