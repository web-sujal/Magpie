'use client'

import { useState } from 'react'
import { cn } from '@/lib/cn'
import type { MenuItem } from './menu'

/** From this many on, there is a box to find one by name. */
const MANY = 8

export const MENU_ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3.5 text-left text-[14px] font-semibold whitespace-nowrap transition-morph hover:rounded-[22px] hover:bg-primary-container hover:text-on-primary-container focus:rounded-[22px] focus:bg-primary-container focus:text-on-primary-container focus:outline-none phone:min-h-12 phone:text-[15px]'

/** The rows of a menu or a sheet. With `find`, a long list can be searched and scrolls. */
const MenuRows = ({ items, onClose, find }: { items: MenuItem[]; onClose: () => void; find?: string }) => {
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const shown = items.filter((i) => i.label.toLowerCase().includes(wanted))
  const pick = (item: MenuItem) => {
    onClose()
    item.onSelect()
  }
  const rows = shown.map((item, i) => (
    // Two tabs can have the same name.
    <button key={i} type="button" role="menuitem" onClick={() => pick(item)} className={cn(MENU_ROW, item.danger && 'text-primary')}>
      {item.icon}
      <span className="truncate">{item.label}</span>
    </button>
  ))
  if (!find) return rows
  return (
    <>
      {items.length >= MANY && (
        <input
          aria-label={find}
          placeholder={find}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && shown[0]) pick(shown[0])
          }}
          className="mb-1 h-11 w-full shrink-0 rounded-[14px] bg-surface-high px-3.5 text-[14px] font-semibold outline-none placeholder:text-text-muted phone:h-12 phone:text-[16px]"
        />
      )}
      <div className="min-h-0 overflow-y-auto">
        {rows}
        {!shown.length && <p className="px-3.5 py-3 text-[14px] text-text-muted">Nothing called that</p>}
      </div>
    </>
  )
}

export default MenuRows
