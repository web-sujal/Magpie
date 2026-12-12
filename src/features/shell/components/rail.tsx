'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { useNavItems } from '../nav'

/** Slim left rail: icon and small label, avatar at the bottom for Settings. */
const Rail = ({ initial }: { initial: string }) => {
  const path = usePathname()
  const { items } = useNavItems()
  return (
    <nav aria-label="Main" className="flex w-24 shrink-0 flex-col items-center gap-2 py-6">
      {items.map(({ href, label, icon: Icon }) => {
        const active = path === href
        return (
          <Link
            key={href}
            href={href}
            className={cn('group flex flex-col items-center gap-1 text-[11.5px] font-bold', active ? 'text-text' : 'text-text-muted')}
            aria-current={active ? 'page' : undefined}
          >
            <span
              className={cn(
                'grid h-8 w-[50px] place-items-center rounded-xl transition-[background-color,border-radius] duration-400 ease-spring group-active:scale-95',
                active ? 'rounded-2xl bg-primary-container text-on-primary-container' : 'group-hover:bg-surface-high',
              )}
            >
              <Icon className={cn('size-6', active && 'nav-swing')} fill={active} />
            </span>
            {label}
          </Link>
        )
      })}
      <Link
        href="/settings"
        aria-label="Settings"
        className="mt-auto grid size-11 place-items-center rounded-[22px] bg-tertiary-container font-display text-[17px] font-extrabold text-on-tertiary-container transition-[border-radius,transform] duration-400 ease-spring hover:rounded-[15px] active:scale-90"
      >
        {initial}
      </Link>
    </nav>
  )
}

export default Rail
