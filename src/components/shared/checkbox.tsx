'use client'

import { useState } from 'react'
import { Check } from '@/components/icons'
import { cn } from '@/lib/cn'
import { feedback } from '@/lib/feedback'

type Props = { checked: boolean; onChange: (checked: boolean) => void; label: string; size?: 'sm' | 'md' | 'lg'; tinted?: boolean }

/** Rounded square when open, circle when done; ticking pops it (DESIGN.md "Shape and motion"). */
const Checkbox = ({ checked, onChange, label, size = 'md', tinted }: Props) => {
  const [pop, setPop] = useState(false)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        if (!checked) {
          setPop(true)
          feedback('done')
        } else feedback('tap')
        onChange(!checked)
      }}
      onAnimationEnd={() => setPop(false)}
      className={cn(
        'relative grid shrink-0 place-items-center border-[2.5px] transition-[border-radius,background-color,border-color,transform] duration-400 ease-spring active:scale-85',
        // A bigger touch target than the box itself.
        'before:absolute before:-inset-2.5 before:content-[""]',
        size === 'sm' && 'size-5 rounded-[7px] border-2',
        size === 'md' && 'size-6 rounded-lg',
        size === 'lg' && 'size-7 rounded-[9px]',
        pop && 'animate-[tick_0.55s_var(--ease-spring)]',
        checked
          ? 'rounded-full! border-primary bg-primary text-on-primary'
          : tinted
            ? // Border follows the row's text colour, so the button itself must keep it; only the tick hides.
              'border-current/60 [&>svg]:invisible'
            : 'border-outline text-transparent hover:border-primary',
      )}
    >
      <Check className={size === 'sm' ? 'size-3.5' : 'size-4.5'} />
    </button>
  )
}

export default Checkbox
