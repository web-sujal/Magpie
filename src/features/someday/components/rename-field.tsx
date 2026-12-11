'use client'

import { useEffect, useRef, useState } from 'react'

/** Rename in place: Enter saves, Escape cancels, leaving saves. */
const RenameField = ({
  initial,
  max,
  onSave,
  onCancel,
  className,
  label,
}: {
  initial: string
  max: number
  onSave: (v: string) => void
  onCancel: () => void
  className?: string
  label: string
}) => {
  const [value, setValue] = useState(initial)
  const done = useRef(false)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.select(), [])
  const finish = (save: boolean) => {
    if (done.current) return
    done.current = true
    if (save && value.trim() && value !== initial) onSave(value)
    else onCancel()
  }
  return (
    <input
      ref={ref}
      aria-label={label}
      value={value}
      maxLength={max}
      size={Math.max(4, value.length)}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') finish(true)
        if (e.key === 'Escape') finish(false)
      }}
      onBlur={() => finish(true)}
      className={className}
    />
  )
}

export default RenameField
