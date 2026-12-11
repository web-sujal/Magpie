'use client'

import { useEffect, useRef, useState } from 'react'
import { LIMITS } from '@/domain/tasks/types'
import { cn } from '@/lib/cn'

type Props = {
  initial: string
  onSave: (value: string) => void
  onCancel: () => void
  className?: string
  label: string
}

/** Edit in place. Enter saves, Escape cancels (TeuxDeux saved on Escape; we do not), leaving saves. */
const InlineInput = ({ initial, onSave, onCancel, className, label }: Props) => {
  const [value, setValue] = useState(initial)
  const done = useRef(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const finish = (save: boolean) => {
    if (done.current) return
    done.current = true
    if (save && value.trim() && value !== initial) onSave(value)
    else onCancel()
  }

  return (
    <textarea
      ref={ref}
      aria-label={label}
      value={value}
      rows={1}
      maxLength={LIMITS.taskText}
      onChange={(e) => setValue(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Enter') {
          e.preventDefault()
          finish(true)
        } else if (e.key === 'Escape') {
          e.preventDefault()
          finish(false)
        }
      }}
      onBlur={() => finish(true)}
      className={cn('block w-full resize-none overflow-hidden bg-transparent outline-none', className)}
    />
  )
}

export default InlineInput
