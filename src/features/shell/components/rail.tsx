'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from '@/components/shared/logo'
import Avatar from '@/features/account/components/avatar'
import { cn } from '@/lib/cn'
import { useNavItems } from '../nav'

/** Slim left rail: the logo, icon and small label, avatar at the bottom for Settings. */
const Rail = () => {
  const path = usePathname()
  const { items } = useNavItems()
  return (
    <nav aria-label="Main" className="recedes flex w-24 shrink-0 flex-col items-center gap-2 py-6">
      <Logo className="mb-4 w-11 text-secondary" />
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
                'grid h-8 w-[50px] place-items-center rounded-xl transition-morph group-active:scale-95',
                active ? 'rounded-2xl bg-primary-container text-on-primary-container' : 'group-hover:bg-surface-high',
              )}
            >
              <Icon className={cn('size-6', active && 'nav-swing')} fill={active} />
            </span>
            {label}
          </Link>
        )
      })}
      <Link href="/settings" aria-label="Settings" className="group mt-auto active:scale-90">
        <Avatar className="size-11 rounded-[22px] text-[17px] transition-morph group-hover:rounded-[15px]" />
      </Link>
    </nav>
  )
}

export default Rail
