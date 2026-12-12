'use client'

import { Check } from '@/components/icons'
import { cn } from '@/lib/cn'

type Props = { checked: boolean; onChange: (checked: boolean) => void; label: string; size?: 'sm' | 'md' | 'lg'; tinted?: boolean }

/** Rounded square when open, circle when done (DESIGN.md "Shape and motion"). */
const Checkbox = ({ checked, onChange, label, size = 'md', tinted }: Props) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation()
      onChange(!checked)
    }}
    className={cn(
      'grid shrink-0 place-items-center border-[2.5px] transition-[border-radius,background-color,border-color,transform] duration-400 ease-spring active:scale-90',
      size === 'sm' && 'size-5 rounded-[7px] border-2',
      size === 'md' && 'size-6 rounded-lg',
      size === 'lg' && 'size-7 rounded-[9px]',
      checked
        ? 'rounded-full! border-primary bg-primary text-on-primary'
        : tinted
          ? // Border follows the row's text colour, so the button itself must keep it; only the tick hides.
            'border-current/60 [&>svg]:invisible'
          : 'border-outline text-transparent hover:border-primary',
    )}
  >
    <Check className={size === 'sm' ? 'size-3' : 'size-3.5'} strokeWidth={3.5} />
  </button>
)

export default Checkbox
