'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean; icon?: ReactNode }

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
            'glass-menu absolute top-full z-40 mt-1.5 max-h-64 max-w-62 min-w-40 animate-pop overflow-y-auto rounded-[20px] p-1.5 shadow-xl',
            align === 'end' ? 'origin-top-right' : 'origin-top-left',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item, i) => (
            <button
              key={i}
              type="button"
              role="menuitem"
              onClick={() => {
                onClose()
                item.onSelect()
              }}
              className={cn(
                'flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3.5 text-left text-[14px] font-semibold whitespace-nowrap transition-morph hover:rounded-[22px] hover:bg-primary-container hover:text-on-primary-container focus:rounded-[22px] focus:bg-primary-container focus:text-on-primary-container focus:outline-none phone:min-h-12 phone:text-[15px]',
                item.danger && 'text-primary',
              )}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default Menu
