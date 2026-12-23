'use client'

import { Check } from '@/components/icons'
import { cn } from '@/lib/cn'
import { useJustChecked } from '@/lib/useJustChecked'

const SIZES = { sm: 'size-5', md: 'size-6', lg: 'size-7' }
// Open: a rounded square. Done: a circle, in px (half the size) so the corner eases smoothly both ways.
const OPEN_RADIUS = { sm: 'rounded-[7px]', md: 'rounded-lg', lg: 'rounded-[9px]' }
const DONE_RADIUS = { sm: 'rounded-[10px]', md: 'rounded-[12px]', lg: 'rounded-[14px]' }

type Props = { checked: boolean; onChange: (checked: boolean) => void; label: string; size?: 'sm' | 'md' | 'lg'; tinted?: boolean }

/** Rounded square when open, circle when done; ticking pops it and draws the tick (DESIGN.md "Shape and motion"). */
const Checkbox = ({ checked, onChange, label, size = 'md', tinted }: Props) => {
  const [just, settled] = useJustChecked(checked)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      // The tick finishes last; ending on the box would cut it short.
      onAnimationEnd={(e) => e.animationName === 'check-draw' && settled()}
      className={cn(
        'relative grid shrink-0 place-items-center border-2 transition-morph active:scale-85',
        // A bigger touch target than the box itself.
        'before:absolute before:-inset-2.5 before:content-[""] [@media(hover:none)]:before:-inset-3',
        SIZES[size],
        just && 'animate-tick',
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
      <Check className={cn(size === 'sm' ? 'size-3.5' : 'size-4.5', just && 'check-draw')} />
    </button>
  )
}

export default Checkbox
