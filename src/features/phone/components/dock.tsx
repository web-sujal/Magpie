'use client'

import { Plus } from '@/components/icons'
import RubberThumb, { type Slot } from '@/components/react-bits/rubber-thumb'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import { useNavItems } from '@/features/shell/nav'
import { useUI } from '@/features/shell/store'
import { cn } from '@/lib/cn'
import { feedback } from '@/lib/feedback'
import { goHome } from '../hooks/home'
import { useDockSwipe } from '../hooks/useDockSwipe'

/** An item at rest, what the lit one has beside its label, and the space between them. As in the classes below. */
const sizes = () => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  return { rest: 3.625 * rem, lit: 2.625 * rem + 18 + 8, gap: 0.25 * rem }
}

/** Floating glass dock with a separate `+`. Tap an item, or swipe anywhere along the bar. Labels are measured after fonts load, so they are never cut off. */
const Dock = ({ onAdd }: { onAdd: () => void }) => {
  const path = usePathname()
  const router = useRouter()
  const { items } = useNavItems()
  const set = useUI((s) => s.set)
  const bar = useRef<HTMLElement>(null)
  const current = items.findIndex(({ href }) => (href === '/' ? path === '/' : path.startsWith(href)))
  // The page takes a moment to change: until then the item swiped to stays lit.
  const [going, setGoing] = useState<{ from: string; to: number } | null>(null)
  const { preview, bind } = useDockSwipe(items.length, current, (to) => {
    feedback('nav')
    setGoing({ from: path, to })
    const { href } = items[to]
    if (href !== '/' || !goHome()) router.push(href)
  })
  const lit = preview ?? (going?.from === path ? going.to : current)

  const [slots, setSlots] = useState<Slot[]>([])
  useLayoutEffect(() => {
    const measure = () => {
      const { rest, lit, gap } = sizes()
      // Where each item will be once it is lit. Worked out, not read: they are on the move when it matters.
      const next = [...(bar.current?.querySelectorAll<HTMLElement>('.dock-label') ?? [])].map((el, i) => {
        const width = (el.firstElementChild as HTMLElement).scrollWidth + 1
        el.style.setProperty('--w', `${width}px`)
        const l = i * (rest + gap)
        return { l, r: l + lit + width }
      })
      setSlots((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next))
    }
    measure()
    void document.fonts.ready.then(measure)
    document.fonts.addEventListener('loadingdone', measure)
    return () => document.fonts.removeEventListener('loadingdone', measure)
  }, [items.length])

  return (
    <div {...bind} className="flex touch-none items-end justify-center gap-3">
      <nav ref={bar} id="dock" aria-label="Main" className="glass-bar pointer-events-auto relative flex gap-1 rounded-full p-1.5">
        <RubberThumb slot={slots[lit] ?? null} index={lit} className="inset-1.5 bg-primary-container" />
        {items.map(({ key, href, label, icon: Icon }, i) => {
          const active = i === lit
          return (
            <Link
              key={key}
              href={href}
              draggable={false}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                feedback('nav')
                if (active) {
                  // Tapped again: back to its start, as in any Android app.
                  e.preventDefault()
                  set(key === 'days' ? { start: null } : { phoneList: null })
                } else if (href === '/' && goHome()) e.preventDefault()
              }}
              className={cn(
                'relative flex h-13 items-center rounded-full px-4 text-[15px] font-bold transition-[color,padding] duration-200 ease-emphasized active:scale-95',
                active ? 'pr-[18px] text-on-primary-container' : 'text-text-muted',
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
        className="pointer-events-auto grid size-16 place-items-center rounded-[22px] bg-primary text-on-primary shadow-lg transition-morph active:scale-[0.94] active:rounded-[32px]"
      >
        <Plus className="size-7" />
      </button>
    </div>
  )
}

export default Dock
