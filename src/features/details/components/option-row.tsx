'use client'

import { ChevronDown } from '@/components/icons'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Props = {
  icon: ReactNode
  iconClass: string
  label: string
  value: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
}

/** A row with a tonal icon and a coloured value chip; opens on its own and stays open between tasks. */
const OptionRow = ({ icon, iconClass, label, value, open, onToggle, children }: Props) => (
  <div>
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="flex w-full items-center gap-3 rounded-xl py-1.5 text-left phone:py-2"
    >
      <span className={cn('grid size-9 place-items-center rounded-xl', iconClass)}>{icon}</span>
      <span className="flex-1 text-[14.5px] font-bold phone:text-[16px]">{label}</span>
      <span className="text-[14px] font-semibold text-text-muted phone:max-w-[55%] phone:truncate">{value}</span>
      <ChevronDown className={cn('size-4.5 text-text-muted transition-transform', open && 'rotate-180')} />
    </button>
    {open && <div className="pt-2 pb-1 pl-12 phone:animate-rise phone:pb-3 phone:pl-0">{children}</div>}
  </div>
)

export default OptionRow
