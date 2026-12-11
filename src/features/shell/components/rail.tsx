'use client'

import { Archive, CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'

const ITEMS = [
  { href: '/', label: 'Days', icon: CalendarDays },
  { href: '/someday', label: 'Someday', icon: Archive },
]

/** Slim left rail: icon and small label, avatar at the bottom for Settings. */
const Rail = ({ initial }: { initial: string }) => {
  const path = usePathname()
  return (
    <nav aria-label="Main" className="flex w-24 shrink-0 flex-col items-center gap-2 py-6">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = path === href
        return (
          <Link key={href} href={href} className="group flex flex-col items-center gap-1 text-[11.5px] font-bold">
            <span
              className={cn(
                'grid h-8 w-14 place-items-center rounded-full transition-colors',
                active ? 'bg-primary-container text-on-primary-container' : 'group-hover:bg-surface-high',
              )}
            >
              <Icon className="size-5" />
            </span>
            {label}
          </Link>
        )
      })}
      <Link
        href="/settings"
        aria-label="Settings"
        className="mt-auto grid size-11 place-items-center rounded-full bg-tertiary-container font-display text-[17px] font-extrabold text-on-tertiary-container"
      >
        {initial}
      </Link>
    </nav>
  )
}

export default Rail
