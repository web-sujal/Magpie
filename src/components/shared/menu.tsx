'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean }

/** A small floating menu (frosted glass). Escape or a click outside closes it. */
const Menu = ({
  open,
  onClose,
  items,
  children,
  align = 'start',
}: {
  open: boolean
  onClose: () => void
  items: MenuItem[]
  children: ReactNode
  align?: 'start' | 'end'
}) => {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && onClose()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey, true)
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus())
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open, onClose])

  return (
    <div ref={box} className="relative">
      {children}
      {open && (
        <div
          role="menu"
          className={cn(
            'glass-menu absolute top-full z-40 mt-1 min-w-40 rounded-[18px] p-1.5 shadow-xl',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                item.onSelect()
              }}
              className={cn(
                'block w-full rounded-xl px-3 py-2 text-left text-[14px] font-semibold hover:bg-surface-highest focus:bg-surface-highest focus:outline-none',
                item.danger && 'text-primary',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default Menu
