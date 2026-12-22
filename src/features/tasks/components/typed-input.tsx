'use client'

import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type InputHTMLAttributes } from 'react'
import type { Mark } from '@/domain/tasks/quick-add'
import { cn } from '@/lib/cn'
import type { Typed } from '../hooks/useTyped'

/** The typed text again, invisible, with a colour behind what was understood. Sits exactly under the field. */
export const Marked = ({ value, marks }: { value: string; marks: readonly Mark[] }) => {
  const sorted = [...marks].sort((a, b) => a.start - b.start)
  return (
    <>
      {sorted.map((m, i) => (
        <span key={m.start}>
          {value.slice(sorted[i - 1]?.end ?? 0, m.start)}
          <mark
            data-understood
            className="rounded-[5px] bg-tertiary-container box-decoration-clone text-transparent shadow-[0_0_0_2px_var(--tertiary-container)]"
          >
            {value.slice(m.start, m.end)}
          </mark>
        </span>
      ))}
      {value.slice(sorted.at(-1)?.end ?? 0)}
    </>
  )
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { typed: Typed; onTyped?: () => void }

/** A one-line field that highlights dates and repeats as they are typed. `className` must set the text style. */
const TypedInput = forwardRef<HTMLInputElement, Props>(({ typed, onTyped, className, ...rest }, ref) => {
  const field = useRef<HTMLInputElement>(null)
  const under = useRef<HTMLSpanElement>(null)
  useImperativeHandle(ref, () => field.current!)

  // A long text scrolls inside the field; the colours move with it.
  const follow = () => {
    if (under.current && field.current) under.current.style.transform = `translateX(${-field.current.scrollLeft}px)`
  }
  useLayoutEffect(follow)

  return (
    <span className="relative flex min-w-0 flex-1">
      <span
        aria-hidden
        className={cn('pointer-events-none absolute inset-0 flex items-center overflow-hidden text-transparent', className)}
      >
        <span className="min-w-0 flex-1 overflow-clip [overflow-clip-margin:3px]">
          <span ref={under} className="block w-max whitespace-pre">
            <Marked value={typed.value} marks={typed.marks} />
          </span>
        </span>
      </span>
      <input
        ref={field}
        {...rest}
        value={typed.value}
        onChange={(e) => {
          typed.onChange(e.target, e.nativeEvent)
          onTyped?.()
        }}
        onScroll={follow}
        onSelect={follow}
        className={cn('relative w-full min-w-0 bg-transparent outline-none placeholder:text-text-muted', className)}
      />
    </span>
  )
})
TypedInput.displayName = 'TypedInput'

export default TypedInput
