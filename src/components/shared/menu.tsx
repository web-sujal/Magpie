'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ChevronRight } from '@/components/icons'
import { cn } from '@/lib/cn'
import MenuRows, { MENU_ROW } from './menu-rows'

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean; icon?: ReactNode }
/** Opens a second menu beside the first. */
export type SubMenu = { label: string; items: MenuItem[]; find: string }

const GAP = 6
const EDGE = 8
/** Passing over a row on the way to another does not open it. */
const HOVER_MS = 120

const within = (at: number, size: number, room: number) => Math.max(EDGE, Math.min(at, room - size - EDGE))

/** Show in the top layer, so nothing around it can cut it off, at the spot `find` picks for its size. */
const usePopover = (ref: RefObject<HTMLElement | null>, find: (box: DOMRect) => { left: number; top: number }) => {
  const latest = useRef(find)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.showPopover()
    // Its own size, before the opening animation scales it.
    const { left, top } = latest.current(new DOMRect(0, 0, el.offsetWidth, el.offsetHeight))
    Object.assign(el.style, {
      left: `${within(left, el.offsetWidth, innerWidth)}px`,
      top: `${within(top, el.offsetHeight, innerHeight)}px`,
    })
  }, [ref])
}

const PANEL = 'glass-menu fixed inset-auto m-0 min-w-40 max-w-62 animate-pop rounded-[20px] p-1.5 text-text shadow-xl'

type PanelProps = { anchor: RefObject<HTMLDivElement | null>; items: (MenuItem | SubMenu)[]; align: 'start' | 'end'; onClose: () => void }

const Panel = ({ anchor, items, align, onClose }: PanelProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [sub, setSub] = useState<string | null>(null)
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined)
  usePopover(ref, ({ width, height }) => {
    const at = anchor.current!.getBoundingClientRect()
    const below = at.bottom + GAP
    return { left: align === 'end' ? at.right - width : at.left, top: below + height > innerHeight - EDGE ? at.top - GAP - height : below }
  })
  useEffect(() => () => clearTimeout(hover.current), [])
  /** A mouse opens by resting on the row and closes by resting on another. */
  const rest = (label: string | null) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      clearTimeout(hover.current)
      if (e.pointerType === 'mouse') hover.current = setTimeout(() => setSub(label), HOVER_MS)
    },
  })

  return (
    <div
      ref={ref}
      popover="manual"
      role="menu"
      // The planner's own keys wait while a menu is open.
      onKeyDown={(e) => e.stopPropagation()}
      className={cn(PANEL, align === 'end' ? 'origin-top-right' : 'origin-top-left')}
    >
      {items.map((item) =>
        'items' in item ? (
          <div key={item.label} {...rest(item.label)}>
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={sub === item.label}
              onClick={() => setSub(item.label)}
              onKeyDown={(e) => e.key === 'ArrowRight' && setSub(item.label)}
              className={cn(MENU_ROW, sub === item.label && 'rounded-[22px] bg-primary-container text-on-primary-container')}
            >
              <span className="truncate">{item.label}</span>
              <ChevronRight className="ml-auto size-4 opacity-60" />
            </button>
            {sub === item.label && <Side beside={ref} item={item} onClose={onClose} onBack={() => setSub(null)} />}
          </div>
        ) : (
          <div key={item.label} {...rest(null)}>
            <MenuRows items={[item]} onClose={onClose} />
          </div>
        ),
      )}
    </div>
  )
}

/** On the right of the first menu, or on the left when there is no room. */
const Side = ({
  beside,
  item,
  onClose,
  onBack,
}: {
  beside: RefObject<HTMLDivElement | null>
  item: SubMenu
  onClose: () => void
  onBack: () => void
}) => {
  const ref = useRef<HTMLDivElement>(null)
  usePopover(ref, ({ width }) => {
    const menu = beside.current!
    const left = parseFloat(menu.style.left)
    const right = left + menu.offsetWidth + 4
    return {
      left: right + width > innerWidth - EDGE ? left - width - 4 : right,
      top: ref.current!.parentElement!.getBoundingClientRect().top - GAP,
    }
  })
  useEffect(() => ref.current?.querySelector<HTMLElement>('input, [role=menuitem]')?.focus({ preventScroll: true }), [])
  return (
    <div
      ref={ref}
      popover="manual"
      role="menu"
      aria-label={item.label}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' || (e.target as HTMLElement).tagName === 'INPUT') return
        e.stopPropagation()
        ref.current?.parentElement?.querySelector('button')?.focus()
        onBack()
      }}
      className={cn(PANEL, 'flex max-h-80 min-w-44 flex-col')}
    >
      <MenuRows items={item.items} onClose={onClose} find={item.find} />
    </div>
  )
}

/** A small floating menu (frosted glass). Escape, scrolling or a click outside closes it; the arrows walk through it. */
const Menu = ({
  open,
  onClose,
  items,
  children,
  align = 'start',
}: {
  open: boolean
  onClose: () => void
  items: (MenuItem | SubMenu)[]
  children: ReactNode
  align?: 'start' | 'end'
}) => {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: Event) => !box.current?.contains(e.target as Node) && onClose()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      e.stopPropagation()
      const menu = document.activeElement?.closest('[role=menu]')
      const rows = [...(menu?.querySelectorAll<HTMLElement>('input, [role=menuitem]') ?? [])].filter(
        (r) => r.closest('[role=menu]') === menu,
      )
      const at = rows.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)
      rows[(at + rows.length) % rows.length]?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('scroll', onDown, true)
    window.addEventListener('resize', onClose)
    window.addEventListener('keydown', onKey, true)
    // Right away: a key pressed at once must find a row to start from.
    box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('scroll', onDown, true)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open, onClose])

  return (
    <div ref={box} className="relative">
      {children}
      {open && <Panel anchor={box} items={items} align={align} onClose={onClose} />}
    </div>
  )
}

export default Menu
