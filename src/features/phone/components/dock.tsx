'use client'

import { Plus } from '@/components/icons'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useNavItems } from '@/features/shell/nav'
import { cn } from '@/lib/cn'
import { feedback } from '@/lib/feedback'

/** Floating glass dock with a separate `+`. Labels are measured after fonts load, so they are never cut off. */
const Dock = ({ onAdd }: { onAdd: () => void }) => {
  const path = usePathname()
  const { items } = useNavItems()
  const bar = useRef<HTMLElement>(null)

  useEffect(() => {
    const measure = () =>
      bar.current?.querySelectorAll<HTMLElement>('.dock-label').forEach((el) => {
        el.style.setProperty('--w', `${(el.firstElementChild as HTMLElement).scrollWidth + 1}px`)
      })
    measure()
    void document.fonts.ready.then(measure)
    document.fonts.addEventListener('loadingdone', measure)
    return () => document.fonts.removeEventListener('loadingdone', measure)
  }, [items.length])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-center gap-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      <nav ref={bar} id="dock" aria-label="Main" className="glass-bar pointer-events-auto relative flex gap-1 rounded-full p-1.5">
        {items.map(({ key, href, label, icon: Icon }) => {
          const active = href === '/' ? path === '/' : path.startsWith(href)
          return (
            <Link
              key={key}
              href={href}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => !active && feedback('nav')}
              className={cn(
                'flex h-13 items-center rounded-full px-4 text-[15px] font-bold transition-[background-color,padding] duration-300 ease-emphasized active:scale-95',
                active ? 'bg-primary-container pr-[18px] text-on-primary-container' : 'text-text-muted',
              )}
            >
              <Icon className="dock-icon size-6.5" fill={active} />
              <span className="dock-label">
                <span className="inline-block">{label}</span>
              </span>
            </Link>
          )
        })}
      </nav>
      <button
        type="button"
        aria-label="New task"
        onClick={() => {
          feedback('open')
          onAdd()
        }}
        className="pointer-events-auto grid size-[62px] place-items-center rounded-[22px] bg-primary text-on-primary shadow-lg transition-[border-radius,transform] duration-400 ease-spring active:scale-[0.94] active:rounded-[31px]"
      >
        <Plus className="size-7" />
      </button>
    </div>
  )
}

export default Dock
