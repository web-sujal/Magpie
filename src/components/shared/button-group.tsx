'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type GroupItem = { key: string; label: ReactNode; title: string; active?: boolean; onClick: () => void }

/** Material 3 Expressive button group: round outer ends, 6px inner corners; the active one turns round. */
const ButtonGroup = ({ items, tone = 'neutral' }: { items: GroupItem[]; tone?: 'neutral' | 'primary' | 'secondary' }) => (
  <div className="flex gap-0.5" role="group">
    {items.map((item, i) => (
      <button
        key={item.key}
        type="button"
        title={item.title}
        aria-label={item.title}
        aria-pressed={item.active}
        onClick={item.onClick}
        className={cn(
          'grid h-11 min-w-11 place-items-center px-3 text-[13px] font-bold transition-[border-radius,background-color] duration-350 ease-spring active:rounded-[14px]!',
          i === 0 ? 'rounded-l-full' : 'rounded-l-md',
          i === items.length - 1 ? 'rounded-r-full' : 'rounded-r-md',
          item.active && 'rounded-full!',
          item.active
            ? tone === 'secondary'
              ? 'bg-secondary text-on-secondary'
              : 'bg-primary-container text-on-primary-container'
            : 'bg-surface-high text-text hover:bg-surface-highest',
        )}
      >
        {item.label}
      </button>
    ))}
  </div>
)

export default ButtonGroup
