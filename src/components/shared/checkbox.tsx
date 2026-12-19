'use client'

import { useState } from 'react'
import { Check } from '@/components/icons'
import { cn } from '@/lib/cn'

const SIZES = { sm: 'size-5 border-2', md: 'size-6', lg: 'size-7' }
// Open: a rounded square. Done: a circle, in px (half the size) so the corner eases smoothly both ways.
const OPEN_RADIUS = { sm: 'rounded-[7px]', md: 'rounded-lg', lg: 'rounded-[9px]' }
const DONE_RADIUS = { sm: 'rounded-[10px]', md: 'rounded-[12px]', lg: 'rounded-[14px]' }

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
        if (!checked) setPop(true)
        onChange(!checked)
      }}
      onAnimationEnd={() => setPop(false)}
      className={cn(
        'relative grid shrink-0 place-items-center border-[2.5px] transition-morph active:scale-85',
        // A bigger touch target than the box itself.
        'before:absolute before:-inset-2.5 before:content-[""]',
        SIZES[size],
        pop && 'animate-[tick_0.3s_var(--ease-spring)] [&>svg]:animate-[draw_0.18s_0.04s_ease-out_backwards]',
        checked
          ? cn(DONE_RADIUS[size], 'border-primary bg-primary text-on-primary')
          : cn(
              OPEN_RADIUS[size],
              tinted
                ? // Border follows the row's text colour, so the button itself must keep it; only the tick hides.
                  'border-current/60 [&>svg]:invisible'
                : 'border-outline text-transparent hover:border-primary',
            ),
      )}
    >
      <Check className={size === 'sm' ? 'size-3.5' : 'size-4.5'} />
    </button>
  )
}

export default Checkbox
