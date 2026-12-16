'use client'

import { useState } from 'react'
import { cn } from '@/lib/cn'

/** Six boxes over one real input, so paste, autofill and the keyboard's code suggestion all just work. */
const CodeSlots = ({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) => {
  const [focused, setFocused] = useState(false)
  return (
    <div className="relative flex w-fit gap-2">
      {Array.from({ length: 6 }, (_, i) => {
        const char = value[i]
        const current = focused && i === Math.min(value.length, 5)
        return (
          <span
            key={i}
            aria-hidden
            className={cn(
              'grid size-13 place-items-center rounded-[16px] font-display text-[24px] font-extrabold tabular-nums transition-morph',
              char ? 'rounded-[20px] bg-primary-container text-on-primary-container' : 'bg-surface-high',
              current && 'ring-2 ring-primary',
            )}
          >
            {char ? (
              <span key={char} className="animate-pop">
                {char}
              </span>
            ) : (
              current && <span className="h-6 w-0.5 animate-pulse rounded-full bg-primary" />
            )}
          </span>
        )
      })}
      <input
        autoFocus
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Code"
        maxLength={6}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="absolute inset-0 cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  )
}

export default CodeSlots
